import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { MotionProvider } from '../context/MotionContext'
import AdminPage from './AdminPage'
import { PATHS } from '../routing/paths'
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
  recentActivity: [],
}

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
    if (path === '/admin/tenants/7/agent-licenses') {
      if (method === 'PUT') licensed = true
      return json({ moduleEnabled: true, licenses: [{ code: 'facturas', name: 'Facturas', area: 'contable', licensed, activeFrom: null, activeUntil: null }] })
    }
    if (path === '/admin/tenants/7') return json({ tenant, modules: ['ai_agents'] })
    return json({ ok: true })
  })
  vi.stubGlobal('fetch', fetchMock)
  return calls
}

function renderAdmin() {
  render(
    <MotionProvider>
      <MemoryRouter initialEntries={[PATHS.admin]}>
        <Routes>
          <Route path={PATHS.admin} element={<AdminPage />} />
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
    expect(screen.queryByRole('button', { name: 'Pagos' })).not.toBeInTheDocument()
  })

  it('abre una empresa, explica que falta licencia y la activa en el servidor', async () => {
    const calls = server()
    renderAdmin()
    fireEvent.click(await screen.findByRole('button', { name: 'Empresas' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Ver Clínica Sonría' }))
    expect(await screen.findByText(/no tiene ningún agente con licencia/)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Plazo al activar o renovar'), { target: { value: '12' } })
    fireEvent.click(screen.getByRole('button', { name: 'Activar Facturas' }))
    expect(await screen.findByRole('button', { name: 'Terminar Facturas' })).toBeInTheDocument()
    expect(calls.find((c) => c.method === 'PUT')).toEqual({ method: 'PUT', path: '/admin/tenants/7/agent-licenses', body: { agents: { facturas: true }, months: 12 } })
  })

  it('apagar un módulo lo guarda en el servidor', async () => {
    const calls = server()
    renderAdmin()
    fireEvent.click(await screen.findByRole('button', { name: 'Empresas' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Ver Clínica Sonría' }))
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Agentes de inteligencia artificial' }))
    await waitFor(() =>
      expect(calls).toContainEqual({ method: 'PUT', path: '/admin/tenants/7/modules', body: { modules: { ai_agents: false } } }),
    )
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
