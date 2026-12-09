import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { MotionProvider } from '../context/MotionContext'
import AdminPage from './AdminPage'
import { PATHS, adminUrl } from '../routing/paths'
import { toSlug, validateTenantForm } from '../utils/adminTenant'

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

const metrics = {
  today: '2026-12-09',
  visits: {
    today: 12, last7: 80, last30: 300, previous30: 200, bva30: 250, clientSites30: 50,
    byDay: Array.from({ length: 30 }, (_, i) => ({ day: `2026-11-${String(i + 1).padStart(2, '0')}`, views: i })),
    topPages: [{ path: '/servicios', views: 120 }],
    topSites: [{ slug: 'sonria', name: 'Clínica Sonría', views: 50 }],
  },
  subscriptions: { total: 3, byStatus: { active: 2, trialing: 1 }, byPlan: { growth: 2, starter: 1 }, trialsEnding7: 1, newTenants30: 2, trialConversion: 67, byIndustry: { health: 2 } },
  ai: { tenantsUsing30: 2, tenantsWithLicense: 3, tenantsWithSubscription: 1, runs30: 40, promptTokens30: 1000, byResult: { ok: 30, revisar: 8, error: 2 }, topAgents: [{ code: 'citas', name: 'Recordatorio de citas', runs: 25 }] },
  people: { active: 9, activeLast7: 4 },
}
const team = [
  { id: '1', email: 'admin@bva.cr', fullName: 'Ana Admin', adminRole: 'owner', twoFactor: true, status: 'active', lastLoginAt: null, createdAt: '2026-01-01T00:00:00Z' },
  { id: '2', email: 'luis@bva.cr', fullName: 'Luis Soporte', adminRole: 'support', twoFactor: false, status: 'active', lastLoginAt: null, createdAt: '2026-01-01T00:00:00Z' },
]
const finance = {
  currency: 'CRC', mrr: '90000.00', arr: '1080000.00', arpa: '30000.00', receivable: '60000.00',
  history: Array.from({ length: 12 }, (_, i) => ({ month: `2026-${String(i + 1).padStart(2, '0')}`, mrr: String(i * 10000), active: i, added: 1, cancelled: i === 10 ? 1 : 0, churnPercent: i === 10 ? 10 : 0 })),
  aging: [{ bucket: '1-5', count: 1, amount: '30000.00' }, { bucket: '6-30', count: 0, amount: '0.00' }, { bucket: '31-60', count: 1, amount: '30000.00' }, { bucket: '61-90', count: 0, amount: '0.00' }, { bucket: '90+', count: 0, amount: '0.00' }],
  overdue: [{ subscriptionId: 3, tenantId: 7, tenantName: 'Clínica Sonría', plan: 'growth', days: 40, amount: '30000.00' }],
  pendingPayments: { count: 2, total: '45000.00', oldestDays: 9 },
}
const systemStatus = {
  checks: [
    { id: 'database', state: 'ok', detail: 'mysql', ms: 4 },
    { id: 'migrations', state: 'ok', detail: '12 aplicadas' },
    { id: 'smtp', state: 'ok', detail: 'Configurado' },
    { id: 'ai', state: 'off', detail: 'Sin AGENTS_LLM_API_KEY: los agentes responden 503' },
    { id: 'n8n', state: 'off', detail: 'Sin N8N_WEBHOOK_URL' },
    { id: 'waha', state: 'error', detail: 'x' },
  ],
  runtime: { node: 'v22.0.0', uptimeMinutes: 90, memoryMb: 120, environment: 'development' },
}
const overview = {
  people: { active: 3, invited: 1, disabled: 0 },
  lastLoginAt: '2026-12-08T15:00:00Z',
  openSessions: 2,
  visits: { last30: 45, byDay: Array.from({ length: 30 }, (_, i) => ({ day: `2026-11-${String(i + 1).padStart(2, '0')}`, views: i % 3 })) },
  ai: { runs30: 12, promptTokens30: 5000 },
  modules: 1,
  billing: { paidTotal: 60000, pendingPayments: 1 },
}
const preview = { tenants: 2, recipients: 2, max: 300, sample: [{ email: 'dueno@sonria.cr', name: 'Dueño', tenant: 'Clínica Sonría' }] }

/** Servidor simulado: guarda cada llamada y responde según la ruta; las licencias cambian al guardar. */
function server({ me = admin }: { me?: Record<string, unknown> } = {}) {
  const calls: Call[] = []
  let licensed = false
  const fetchMock = vi.fn(async (url: string, init: RequestInit = {}) => {
    const path = url.replace(/^.*\/api/, '')
    const method = init.method ?? 'GET'
    calls.push({ method, path, body: init.body ? JSON.parse(String(init.body)) : null })
    if (path === '/admin/auth/me') return json({ admin: me })
    if (path === '/admin/team') return json({ items: team })
    if (path === '/admin/finance') return json({ currencies: [finance] })
    if (path === '/admin/system') return json(systemStatus)
    if (path === '/admin/system/smtp-test') return json({ ok: true, to: 'admin@bva.cr' })
    if (path === '/admin/auth/2fa/setup') return json({ secret: 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP', uri: 'otpauth://totp/BVA%20Admin%3Aadmin%40bva.cr?secret=JBSWY3DPEHPK3PXP' })
    if (path === '/admin/dashboard') return json(dashboard)
    if (path.startsWith('/admin/tenants?')) return json({ items: [tenant], total: 1, page: 1 })
    if (path === '/admin/modules') return json({ modules: [{ key: 'ai_agents', label: 'Agentes de inteligencia artificial' }] })
    if (path === '/admin/tenants/7/users') return json({ users: [] })
    if (path === '/admin/tenants/7/agent-licenses') {
      if (method === 'PUT') licensed = true
      return json({ moduleEnabled: true, licenses: [{ code: 'facturas', name: 'Facturas', area: 'contable', licensed, activeFrom: null, activeUntil: null }] })
    }
    if (path === '/admin/tenants/7') return json({ tenant, modules: ['ai_agents'] })
    if (path === '/admin/tenants/7/overview') return json({ overview })
    if (path.startsWith('/admin/audit-logs?')) return json({ items: [{ id: 1, actorLabel: 'root@bva.cr', actorKind: 'super_admin', tenantId: 7, action: 'tenant.update', ip: null, createdAt: '2026-12-08T15:00:00Z' }], total: 1, page: 1 })
    if (path.startsWith('/admin/subscriptions?')) return json({ items: [subscription], total: 1, page: 1, pages: 1 })
    if (path.startsWith('/admin/payments?')) return json({ items: [payment], total: 1, page: 1, pages: 1 })
    if (path.startsWith('/platform/notes')) return json({ items: [], pages: 1 })
    if (path.startsWith('/admin/requests?')) return json({ items: [], total: 0, page: 1 })
    if (path === '/admin/revenue') return json({ currencies: [revenue] })
    if (path === '/admin/metrics') return json(metrics)
    if (path.startsWith('/admin/search?')) return json({ tenants: [{ id: '7', name: 'Clínica Sonría', slug: 'sonria', status: 'active' }], users: [], payments: [], requests: [] })
    if (path === '/admin/emails/preview') return json(preview)
    if (path === '/admin/emails' && method === 'POST') return json({ broadcast: { id: 1, subject: 'x', purpose: 'service', recipients: 2, sent: 0, failed: 0, status: 'sending', createdAt: '2026-12-09T10:00:00Z' } }, 202)
    if (path.startsWith('/admin/emails')) return json({ items: [], total: 0 })
    return json({ ok: true })
  })
  vi.stubGlobal('fetch', fetchMock)
  return calls
}

function renderAdmin(path: string = PATHS.admin) {
  render(
    <MotionProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path={`${PATHS.admin}/*`} element={<AdminPage />} />
          <Route path={PATHS.login} element={<p>Página de ingreso</p>} />
        </Routes>
      </MemoryRouter>
    </MotionProvider>,
  )
}

describe('panel de super administrador con la API', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('muestra las cifras del servidor, sin datos de ejemplo', async () => {
    server()
    renderAdmin()
    expect(await screen.findByText('Ingresos fallidos (24 h)')).toBeInTheDocument()
    expect(screen.getByText(/Datos reales del servidor/)).toBeInTheDocument()
  })

  it('desde «Por atender» abre los pagos ya filtrados por pendientes', async () => {
    const calls = server()
    renderAdmin()
    fireEvent.click(await screen.findByRole('button', { name: /Pagos por confirmar/ }))
    await waitFor(() => expect(calls.some((c) => c.path.startsWith('/admin/payments?') && c.path.includes('status=pending'))).toBe(true))
  })

  it('abre una empresa, explica que falta licencia y la activa en el servidor', async () => {
    const calls = server()
    renderAdmin()
    fireEvent.click(await screen.findByRole('button', { name: 'Empresas' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Ver Clínica Sonría' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Agentes' }))
    expect(await screen.findByText(/no tiene ningún agente con licencia/)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Plazo al activar o renovar'), { target: { value: '12' } })
    fireEvent.click(screen.getByRole('button', { name: 'Activar Facturas' }))
    expect(await screen.findByRole('button', { name: 'Terminar Facturas' })).toBeInTheDocument()
    expect(calls.find((c) => c.method === 'PUT')).toEqual({ method: 'PUT', path: '/admin/tenants/7/agent-licenses', body: { agents: { facturas: true }, months: 12 } })
  })

  it('la ficha de una empresa pide cobros y notas de esa empresa, pero no sus solicitudes (son confidenciales)', async () => {
    const calls = server()
    renderAdmin()
    fireEvent.click(await screen.findByRole('button', { name: 'Empresas' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Ver Clínica Sonría' }))
    const asked = (prefix: string) => waitFor(() => expect(calls.some((c) => c.path.startsWith(prefix) && c.path.includes('tenantId=7'))).toBe(true))
    fireEvent.click(await screen.findByRole('button', { name: 'Cobros' }))
    await asked('/admin/subscriptions?')
    await asked('/admin/payments?')
    const chips = screen.getByRole('group', { name: 'Secciones de la empresa' })
    expect(within(chips).queryByRole('button', { name: 'Solicitudes' })).not.toBeInTheDocument()
    fireEvent.click(within(chips).getByRole('button', { name: 'Notas' }))
    await asked('/platform/notes?')
    expect(screen.queryByLabelText('Filtrar por empresa')).not.toBeInTheDocument()
    expect(calls.some((c) => c.path.startsWith('/admin/requests'))).toBe(false)
  })

  it('cada sección tiene su dirección: un enlace abre la ficha de la empresa directamente', async () => {
    server()
    renderAdmin('/admin/empresas/7')
    expect(await screen.findByRole('heading', { name: 'Clínica Sonría' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Volver/ }))
    expect(await screen.findByRole('button', { name: 'Ver Clínica Sonría' })).toBeInTheDocument()
  })

  it('la búsqueda general salta a la empresa encontrada', async () => {
    const calls = server()
    renderAdmin()
    fireEvent.change(await screen.findByLabelText('Buscar en el panel'), { target: { value: 'sonr' } })
    fireEvent.click(await screen.findByRole('button', { name: /Clínica Sonría/ }))
    expect(await screen.findByRole('heading', { name: 'Clínica Sonría' })).toBeInTheDocument()
    expect(calls.some((c) => c.path === '/admin/search?q=sonr')).toBe(true)
  })

  it('el resumen muestra visitas, suscripciones y uso de IA', async () => {
    server()
    renderAdmin()
    expect((await screen.findAllByText('Visitas por día (30 días)')).length).toBe(2) // gráfico y tabla para lectores de pantalla
    expect(screen.getByText('▲ 50 % frente a los 30 días anteriores')).toBeInTheDocument()
    expect(screen.getByText('/servicios')).toBeInTheDocument()
    expect(screen.getByText('Empresas que usaron IA (30 días)')).toBeInTheDocument()
    expect(screen.getByText('Recordatorio de citas')).toBeInTheDocument()
  })

  it('correos: la plantilla llena el texto, cuenta destinatarios y pide confirmar antes de enviar', async () => {
    const calls = server()
    renderAdmin()
    fireEvent.click(await screen.findByRole('button', { name: 'Correos' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Prueba por terminar' }))
    expect(screen.getByLabelText('Asunto')).toHaveValue('{empresa}: su prueba gratis está por terminar')
    expect(await screen.findByText('2 personas de 2 empresas')).toBeInTheDocument()
    await waitFor(() => expect(calls.at(-1)?.body).toMatchObject({ audience: { tenantStatuses: ['trial'], roles: ['owner'] }, purpose: 'service' }))
    fireEvent.click(screen.getByRole('button', { name: 'Enviar correo →' }))
    expect(calls.some((c) => c.method === 'POST' && c.path === '/admin/emails')).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Sí, enviar' }))
    await waitFor(() => expect(calls.find((c) => c.method === 'POST' && c.path === '/admin/emails')?.body).toMatchObject({ subject: '{empresa}: su prueba gratis está por terminar', purpose: 'service' }))
    expect(await screen.findByText('Correo en camino. El avance se ve en el historial.')).toBeInTheDocument()
  })

  it('apagar un módulo lo guarda en el servidor', async () => {
    const calls = server()
    renderAdmin()
    fireEvent.click(await screen.findByRole('button', { name: 'Empresas' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Ver Clínica Sonría' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Datos' }))
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Agentes de inteligencia artificial' }))
    await waitFor(() =>
      expect(calls).toContainEqual({ method: 'PUT', path: '/admin/tenants/7/modules', body: { modules: { ai_agents: false } } }),
    )
  })

  it('empresas: los filtros y el orden viajan al servidor', async () => {
    const calls = server()
    renderAdmin(adminUrl('tenants'))
    fireEvent.change(await screen.findByLabelText('Plan'), { target: { value: 'growth' } })
    fireEvent.change(screen.getByLabelText('Cobro'), { target: { value: 'expired' } })
    fireEvent.change(screen.getByLabelText('Ordenar'), { target: { value: 'name' } })
    await waitFor(() => expect(calls.map((c) => c.path)).toContain('/admin/tenants?page=1&limit=25&plan=growth&billing=expired&sort=name'))
    fireEvent.click(screen.getByRole('button', { name: 'Quitar filtros' }))
    await waitFor(() => expect(calls.at(-1)?.path).toBe('/admin/tenants?page=1&limit=25'))
  })

  it('la ficha abre en «Resumen» con cifras e historial, y suspender guarda el motivo', async () => {
    const calls = server()
    renderAdmin(adminUrl('tenants', 7))
    expect(await screen.findByText('Personas activas')).toBeInTheDocument()
    expect(screen.getByText('2 sesiones abiertas')).toBeInTheDocument()
    expect(screen.getByText('1 pago por confirmar')).toBeInTheDocument()
    expect(await screen.findByText('root@bva.cr')).toBeInTheDocument()
    expect(calls.map((c) => c.path)).toContain('/admin/audit-logs?page=1&limit=10&tenantId=7')
    fireEvent.change(screen.getByLabelText('Motivo (se guarda al suspender o cancelar)'), { target: { value: 'Pago atrasado' } })
    fireEvent.change(screen.getByLabelText('Estado de la cuenta'), { target: { value: 'suspended' } })
    await waitFor(() =>
      expect(calls).toContainEqual({ method: 'PATCH', path: '/admin/tenants/7', body: { status: 'suspended', statusReason: 'Pago atrasado' } }),
    )
  })

  it('datos legales: guarda y manda vacío como null', async () => {
    const calls = server()
    renderAdmin(adminUrl('tenants', 7))
    fireEvent.click(await screen.findByRole('button', { name: 'Datos' }))
    fireEvent.change(await screen.findByLabelText('Razón social'), { target: { value: ' Clínica Sonría S.A. ' } })
    fireEvent.change(screen.getByLabelText('Cédula jurídica o física'), { target: { value: '3-101-123456' } })
    fireEvent.click(screen.getAllByRole('button', { name: 'Guardar datos' })[1]!)
    await waitFor(() =>
      expect(calls).toContainEqual({
        method: 'PATCH',
        path: '/admin/tenants/7',
        body: { legalName: 'Clínica Sonría S.A.', legalId: '3-101-123456', phone: null, billingEmail: null, address: null },
      }),
    )
  })

  it('equipo: el dueño ve a todos, cambia un rol y agrega a alguien; nunca se toca a sí mismo', async () => {
    const calls = server({ me: { ...admin, adminRole: 'owner', twoFactor: true } })
    renderAdmin(adminUrl('team'))
    expect(await screen.findByText('Luis Soporte')).toBeInTheDocument()
    expect(screen.getByText('1 persona del equipo no tiene verificación en dos pasos.')).toBeInTheDocument()
    expect(screen.queryByLabelText('Rol de Ana Admin')).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Rol de Luis Soporte'), { target: { value: 'finance' } })
    await waitFor(() => expect(calls).toContainEqual({ method: 'PATCH', path: '/admin/team/2', body: { adminRole: 'finance' } }))
    fireEvent.change(screen.getByLabelText('Nombre completo'), { target: { value: ' Marta Finanzas ' } })
    fireEvent.change(screen.getByLabelText('Correo'), { target: { value: 'marta@bva.cr' } })
    fireEvent.change(screen.getByLabelText('Contraseña temporal (12 caracteres o más)'), { target: { value: 'ClaveSegura2026' } })
    fireEvent.click(screen.getByRole('button', { name: 'Agregar' }))
    await waitFor(() =>
      expect(calls).toContainEqual({ method: 'POST', path: '/admin/team', body: { fullName: 'Marta Finanzas', email: 'marta@bva.cr', adminRole: 'support', password: 'ClaveSegura2026' } }),
    )
  })

  it('mi cuenta: activa la verificación en dos pasos con la llave y un código; sin ser dueño no ve el equipo', async () => {
    const calls = server({ me: { ...admin, adminRole: 'readonly', twoFactor: false } })
    renderAdmin(adminUrl('team'))
    expect(await screen.findByText('Solo un dueño del equipo ve y cambia esta lista.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Activar' }))
    expect(await screen.findByText('JBSW Y3DP EHPK 3PXP JBSW Y3DP EHPK 3PXP')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Código de 6 dígitos'), { target: { value: '123456' } })
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar y activar' }))
    await waitFor(() => expect(calls).toContainEqual({ method: 'POST', path: '/admin/auth/2fa/enable', body: { code: '123456' } }))
    expect(calls.some((c) => c.path === '/admin/team')).toBe(false)
  })

  it('finanzas: MRR, antigüedad de lo vencido y salto a la empresa atrasada', async () => {
    server()
    renderAdmin(adminUrl('finance'))
    expect(await screen.findByText('Promedio por empresa')).toBeInTheDocument()
    expect(screen.getByText(/Al año: .*1\s?080\s?000/)).toBeInTheDocument()
    // Aparece en la leyenda del gráfico y en la tabla.
    expect(screen.getAllByText('31 a 60 días')).toHaveLength(2)
    expect(screen.getByText('2 · el más viejo de hace 9 días')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    expect(await screen.findByRole('heading', { name: 'Clínica Sonría' })).toBeInTheDocument()
  })

  it('estado del sistema: muestra cada pieza y envía el correo de prueba', async () => {
    const calls = server()
    renderAdmin(adminUrl('system'))
    expect(await screen.findByText('Base de datos')).toBeInTheDocument()
    expect(screen.getByText('mysql · 4 ms')).toBeInTheDocument()
    expect(screen.getAllByText('Sin configurar')).toHaveLength(2)
    expect(screen.getByText('Con fallas')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Enviarme un correo de prueba' }))
    expect(await screen.findByText(/Correo de prueba enviado a admin@bva.cr/)).toBeInTheDocument()
    expect(calls).toContainEqual({ method: 'POST', path: '/admin/system/smtp-test', body: {} })
  })

  it('registra un pago de una suscripción con los datos del servidor', async () => {
    const calls = server()
    renderAdmin()
    fireEvent.click(await screen.findByRole('button', { name: 'Suscripciones' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Registrar pago: Clínica Sonría' }))
    fireEvent.change(screen.getByLabelText('Número de comprobante (opcional)'), { target: { value: 'C-9' } })
    fireEvent.click(screen.getByLabelText('Renovar el periodo'))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar pago' }))
    await waitFor(() => expect(calls.find((c) => c.method === 'POST')).toBeDefined())
    const call = calls.find((c) => c.method === 'POST')!
    expect(call.path).toBe('/admin/subscriptions/3/payments')
    expect(call.body).toMatchObject({ amount: 30000, method: 'sinpe', status: 'paid', reference: 'C-9', renew: true })
  })

  it('confirma un pago pendiente y muestra los ingresos', async () => {
    const calls = server()
    renderAdmin()
    fireEvent.click(await screen.findByRole('button', { name: 'Pagos' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Confirmar y renovar: Clínica Sonría' }))
    await waitFor(() => expect(calls).toContainEqual({ method: 'PATCH', path: '/admin/payments/8', body: { status: 'paid', renew: true } }))
    fireEvent.click(screen.getByRole('button', { name: 'Ingresos' }))
    expect(await screen.findByRole('heading', { name: 'Cobrado por mes (CRC)' })).toBeInTheDocument()
  })

  it('con sesión de empresa muestra «Sin permiso» con enlace a su panel', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => (url.includes('/admin/') ? json({ error: 'No' }, 403) : json({ user: { role: 'owner' } }))),
    )
    renderAdmin()
    expect(await screen.findByRole('heading', { name: 'Sin permiso para esta sección' })).toBeInTheDocument()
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
