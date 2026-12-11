import { afterEach, describe, expect, it, vi } from 'vitest'
import { within } from '@testing-library/dom'
import { AdminPage } from './admin-page'
import { PATHS } from '../routing/paths'
import { toSlug, validateTenantForm } from '../utils/adminTenant'
import { click, findByLabelText, findByRole, findByText, render, routeTo, screen, type, waitFor } from '../test/render'

type Call = { method: string; path: string; body: unknown }

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const admin = { id: '1', email: 'admin@bva.cr', fullName: 'Ana Admin', role: 'super_admin' }
const tenant = { id: 7, slug: 'sonria', name: 'Clínica Sonría', industry: 'health', primaryColor: '#2F5BFF', logoUrl: null, status: 'active', createdAt: '2026-01-10T12:00:00Z' }
const dashboard = {
  tenants: { total: 4, byStatus: { active: 3, trial: 1 } },
  requests: { new: 2, open: 5 },
  campaigns: { active: 1 },
  security: { activeBlocks: 0, openSessions: 1, failedLogins24h: 0 },
  attention: { pendingPayments: 1, graceSubscriptions: 0, expiredSubscriptions: 0, pendingDeletions: 0, agentOrdersInReview: 0 },
  recentActivity: [],
}

const subscription = { id: 3, tenantId: 7, tenant: 'Clínica Sonría', plan: 'growth', status: 'active', billingCycle: 'monthly', price: '30000.00', currency: 'CRC', currentPeriodStart: '2026-11-01', currentPeriodEnd: '2026-12-01' }
const payment = { id: 8, subscriptionId: 3, tenant: 'Clínica Sonría', amount: '30000.00', currency: 'CRC', method: 'sinpe', status: 'pending', paidOn: '2026-11-30', reference: null }
const revenue = { currency: 'CRC', activeSubscriptions: 1, monthlyRecurring: '30000.00', collectedThisMonth: '0.00', pending: '30000.00', byMonth: [{ month: '2026-12', total: '0.00' }] }

/** Servidor simulado: guarda cada llamada y responde según la ruta; las licencias cambian al guardar. */
function server() {
  const calls: Call[] = []
  let licensed = false
  const fetchMock = vi.fn(async (url: string, init: RequestInit = {}) => {
    const path = url.replace(/^.*\/api/, '')
    const method = init.method ?? 'GET'
    calls.push({ method, path, body: init.body ? JSON.parse(String(init.body)) : null })
    if (path === '/admin/auth/me') return json({ admin })
    if (path === '/admin/dashboard') return json(dashboard)
    if (path.startsWith('/admin/tenants?')) return json({ items: [tenant], total: 1, page: 1 })
    if (path === '/admin/modules') return json({ modules: [{ key: 'ai_agents', label: 'Agentes de inteligencia artificial' }] })
    if (path === '/admin/tenants/7/users') return json({ users: [] })
    if (path === '/admin/tenants/7/agent-licenses') {
      if (method === 'PUT') licensed = true
      return json({ moduleEnabled: true, licenses: [{ code: 'facturas', name: 'Facturas', area: 'contable', licensed, activeFrom: null, activeUntil: null }] })
    }
    if (path === '/admin/tenants/7') return json({ tenant, modules: ['ai_agents'] })
    if (path.startsWith('/admin/subscriptions?')) return json({ items: [subscription], total: 1, page: 1, pages: 1 })
    if (path.startsWith('/admin/payments?')) return json({ items: [payment], total: 1, page: 1, pages: 1 })
    if (path.startsWith('/platform/notes')) return json({ items: [], pages: 1 })
    if (path.startsWith('/admin/requests?')) return json({ items: [], total: 0, page: 1 })
    if (path === '/admin/revenue') return json({ currencies: [revenue] })
    return json({ ok: true })
  })
  vi.stubGlobal('fetch', fetchMock)
  return calls
}

async function show() {
  await routeTo(PATHS.admin)
  await render(AdminPage)
}

describe('panel de super administrador con la API', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('muestra las cifras del servidor, sin datos de ejemplo', async () => {
    server()
    await show()
    // La primera carga del panel baja también los íconos del menú: en las pruebas puede tardar unos segundos.
    expect(await screen.findByText('Ingresos fallidos (24 h)', {}, { timeout: 50_000 })).toBeInTheDocument()
    expect(screen.getByText(/Datos reales del servidor/)).toBeInTheDocument()
  }, 60_000)

  it('desde «Por atender» abre los pagos ya filtrados por pendientes', async () => {
    const calls = server()
    await show()
    await click(await findByRole('button', { name: /Pagos por confirmar/ }))
    await waitFor(() => expect(calls.some((c) => c.path.startsWith('/admin/payments?') && c.path.includes('status=pending'))).toBe(true))
  })

  it('abre una empresa, explica que falta licencia y la activa en el servidor', async () => {
    const calls = server()
    await show()
    await click(await findByRole('button', { name: 'Empresas' }))
    await click(await findByRole('button', { name: 'Ver Clínica Sonría' }))
    await click(await findByRole('button', { name: 'Agentes' }))
    expect(await findByText(/no tiene ningún agente con licencia/)).toBeInTheDocument()
    await type(screen.getByLabelText('Plazo al activar o renovar'), '12')
    await click(screen.getByRole('button', { name: 'Activar Facturas' }))
    expect(await findByRole('button', { name: 'Terminar Facturas' })).toBeInTheDocument()
    expect(calls.find((c) => c.method === 'PUT')).toEqual({ method: 'PUT', path: '/admin/tenants/7/agent-licenses', body: { agents: { facturas: true }, months: 12 } })
  })

  it('la ficha de una empresa pide cobros, solicitudes y notas solo de esa empresa', async () => {
    const calls = server()
    await show()
    await click(await findByRole('button', { name: 'Empresas' }))
    await click(await findByRole('button', { name: 'Ver Clínica Sonría' }))
    const asked = (prefix: string) => waitFor(() => expect(calls.some((c) => c.path.startsWith(prefix) && c.path.includes('tenantId=7'))).toBe(true))
    await click(await findByRole('button', { name: 'Cobros' }))
    await asked('/admin/subscriptions?')
    await asked('/admin/payments?')
    const chips = screen.getByRole('group', { name: 'Secciones de la empresa' })
    await click(within(chips).getByRole('button', { name: 'Solicitudes' }))
    await asked('/admin/requests?')
    await click(within(chips).getByRole('button', { name: 'Notas' }))
    await asked('/platform/notes?')
    expect(screen.queryByLabelText('Filtrar por empresa')).not.toBeInTheDocument()
  })

  it('apagar un módulo lo guarda en el servidor', async () => {
    const calls = server()
    await show()
    await click(await findByRole('button', { name: 'Empresas' }))
    await click(await findByRole('button', { name: 'Ver Clínica Sonría' }))
    await click(await findByRole('button', { name: 'General' }))
    await click(await findByRole('checkbox', { name: 'Agentes de inteligencia artificial' }))
    await waitFor(() => expect(calls).toContainEqual({ method: 'PUT', path: '/admin/tenants/7/modules', body: { modules: { ai_agents: false } } }))
  })

  it('registra un pago de una suscripción con los datos del servidor', async () => {
    const calls = server()
    await show()
    await click(await findByRole('button', { name: 'Suscripciones' }))
    await click(await findByRole('button', { name: 'Registrar pago: Clínica Sonría' }))
    await type(await findByLabelText('Número de comprobante (opcional)'), 'C-9')
    await click(screen.getByLabelText('Renovar el periodo'))
    await click(screen.getByRole('button', { name: 'Guardar pago' }))
    await waitFor(() => expect(calls.find((c) => c.method === 'POST')).toBeDefined())
    const call = calls.find((c) => c.method === 'POST')!
    expect(call.path).toBe('/admin/subscriptions/3/payments')
    expect(call.body).toMatchObject({ amount: 30000, method: 'sinpe', status: 'paid', reference: 'C-9', renew: true })
  })

  it('confirma un pago pendiente y muestra los ingresos', async () => {
    const calls = server()
    await show()
    await click(await findByRole('button', { name: 'Pagos' }))
    await click(await findByRole('button', { name: 'Confirmar y renovar: Clínica Sonría' }))
    await waitFor(() => expect(calls).toContainEqual({ method: 'PATCH', path: '/admin/payments/8', body: { status: 'paid', renew: true } }))
    await click(screen.getByRole('button', { name: 'Ingresos' }))
    expect(await findByRole('heading', { name: 'Cobrado por mes (CRC)' })).toBeInTheDocument()
  })

  it('con sesión de empresa muestra «Sin permiso» con enlace a su panel', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => (url.includes('/admin/') ? json({ error: 'No' }, 403) : json({ user: { role: 'owner' } }))))
    await show()
    expect(await findByRole('heading', { name: 'Sin permiso para esta sección' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ir al panel de mi empresa' })).toHaveAttribute('href', PATHS.panel)
  })
})

describe('alta de empresas', () => {
  it('propone el identificador y valida como el servidor', () => {
    expect(toSlug('  Café La Esquina S.A. ')).toBe('cafe-la-esquina-s-a')
    const base = { name: 'X', slug: 'x', industry: 'other', color: '#2F5BFF', ownerName: '', ownerEmail: '', ownerPassword: '' }
    expect(validateTenantForm(base)).toEqual({})
    expect(Object.keys(validateTenantForm({ ...base, slug: 'Con Espacios', color: 'azul', ownerEmail: 'a@b.cr' }))).toEqual(['slug', 'color', 'owner'])
  })
})
