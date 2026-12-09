import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { MotionProvider } from '../context/MotionContext'
import AdminPage from './AdminPage'
import { PATHS, adminUrl, companyUrl } from '../routing/paths'
import { tenantsFromFilter } from '../hooks/useAdminMail'
import { attentionItems } from '../utils/adminAttention'
import type { AdminDashboard } from '../services/adminTenantService'
import { adminLive } from '../content/es'

type Call = { method: string; path: string; body: unknown }
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const admin = { id: '1', email: 'admin@bva.cr', fullName: 'Ana Admin', role: 'super_admin', adminRole: 'owner' }
const company = (id: number, name: string) => ({ id, slug: `e${id}`, name, industry: 'health', primaryColor: '#2F5BFF', logoUrl: null, status: 'active', createdAt: '2026-01-10T12:00:00Z' })
const bulk = adminLive.companies.bulk

function server() {
  const calls: Call[] = []
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit = {}) => {
    const path = url.replace(/^.*\/api/, '')
    const method = init.method ?? 'GET'
    calls.push({ method, path, body: init.body ? JSON.parse(String(init.body)) : null })
    if (path === '/admin/auth/me') return json({ admin })
    if (path.startsWith('/admin/tenants?')) return json({ items: [company(7, 'Clínica Sonría'), company(8, 'Hotel Arenal'), company(9, 'Café Tico')], total: 3, page: 1 })
    if (path === '/admin/tenants/bulk-status') return json({ updated: 1, skipped: 1 })
    if (path === '/admin/tenants/7') return json({ tenant: company(7, 'Clínica Sonría'), modules: [] })
    if (path === '/admin/tenants/7/users') return json({ users: [] })
    if (path === '/admin/emails/preview') return json({ tenants: 2, recipients: 2, max: 300, sample: [] })
    if (path.startsWith('/admin/emails')) return json({ items: [], total: 0 })
    return json({ ok: true })
  }))
  return calls
}

function Where() {
  const { pathname, search } = useLocation()
  return <p data-testid="where">{pathname + search}</p>
}

function renderAdmin(path: string) {
  render(
    <MotionProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path={`${PATHS.admin}/*`} element={<><AdminPage /><Where /></>} />
        </Routes>
      </MemoryRouter>
    </MotionProvider>,
  )
}

describe('extras del panel de BVA', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('acciones en lote: cambia el estado de varias empresas y abre Correos solo con ellas', async () => {
    const calls = server()
    vi.stubGlobal('confirm', vi.fn(() => true))
    renderAdmin(adminUrl('tenants'))
    fireEvent.click(await screen.findByLabelText(bulk.select('Clínica Sonría'), undefined, { timeout: 5000 }))
    fireEvent.click(screen.getByLabelText(bulk.select('Hotel Arenal')))
    expect(screen.getByText(bulk.selected(2))).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(bulk.status), { target: { value: 'suspended' } })
    fireEvent.change(screen.getByLabelText(bulk.reason), { target: { value: 'Pago atrasado' } })
    fireEvent.click(screen.getByRole('button', { name: bulk.apply }))
    expect(await screen.findByText(bulk.done(1, 1))).toBeInTheDocument()
    expect(calls).toContainEqual({ method: 'POST', path: '/admin/tenants/bulk-status', body: { ids: ['7', '8'], status: 'suspended', statusReason: 'Pago atrasado' } })

    fireEvent.click(screen.getByLabelText(bulk.selectAll))
    expect(screen.getByText(bulk.selected(3))).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: bulk.mail }))
    expect(await screen.findByText(adminLive.mail.chosen(3))).toBeInTheDocument()
    await waitFor(() => {
      const preview = calls.filter((c) => c.path === '/admin/emails/preview').at(-1)
      expect((preview?.body as { audience: { tenantIds: string[] } }).audience.tenantIds).toEqual(['7', '8', '9'])
    }, { timeout: 2000 })
  })

  it('la pestaña de la ficha va en la dirección', async () => {
    const calls = server()
    renderAdmin(companyUrl(7, 'users'))
    await waitFor(() => expect(calls.some((c) => c.path === '/admin/tenants/7/users')).toBe(true), { timeout: 5000 })
    const tabs = within(await screen.findByRole('group', { name: adminLive.detail.sections }))
    fireEvent.click(tabs.getByRole('button', { name: adminLive.detail.tabs.billing }))
    expect(screen.getByTestId('where')).toHaveTextContent('/admin/empresas/7?pestana=cobros')
    fireEvent.click(tabs.getByRole('button', { name: adminLive.detail.tabs.summary }))
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/admin\/empresas\/7$/)
  })

  it('lee las empresas elegidas del filtro y pone los tickets en «Por atender»', () => {
    expect(tenantsFromFilter('empresas:3-8-x-3')).toEqual(['3', '8'])
    expect(tenantsFromFilter('pending')).toEqual([])
    const data = {
      attention: { pendingPayments: 0, graceSubscriptions: 0, expiredSubscriptions: 0, pendingDeletions: 0, agentOrdersInReview: 0, openTickets: 3, overdueTickets: 1 },
      requests: { new: 0, open: 0 },
      security: { activeBlocks: 0, openSessions: 0, failedLogins24h: 0 },
    } as unknown as AdminDashboard
    expect(attentionItems(data).map((i) => [i.key, i.count, i.tab])).toEqual([['overdueTickets', 1, 'support'], ['openTickets', 3, 'support']])
  })
})
