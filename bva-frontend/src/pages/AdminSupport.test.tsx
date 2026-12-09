import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { MotionProvider } from '../context/MotionContext'
import AdminPage from './AdminPage'
import { PATHS, adminUrl } from '../routing/paths'
import { DEFAULT_NET_PRICING } from '../config/pricing'
import { adminLive } from '../content/es'

type Call = { method: string; path: string; body: unknown }
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const admin = { id: '1', email: 'admin@bva.cr', fullName: 'Ana Admin', role: 'super_admin', adminRole: 'owner' }
const ticket = {
  id: '12', number: '#000012', subject: 'No carga la agenda', category: 'technical', priority: 'high', status: 'open',
  tenant: { id: '7', name: 'Clínica Sonría', slug: 'sonria' }, requester: { name: 'Dueña', email: 'duena@sonria.cr' }, assignee: null,
  lastMessageAt: '2026-12-09T10:00:00Z', createdAt: '2026-12-09T10:00:00Z', resolvedAt: null, firstResponseAt: null, dueAt: '2026-12-09T08:00:00Z', overdue: true,
}
const settings = {
  pricing: { value: DEFAULT_NET_PRICING, defaults: DEFAULT_NET_PRICING, custom: false, updatedAt: null, updatedBy: null },
  support: { value: { firstResponseHours: 24, notifyEmail: null }, defaults: { firstResponseHours: 24, notifyEmail: null }, custom: false, updatedAt: null, updatedBy: null },
}

function server() {
  const calls: Call[] = []
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit = {}) => {
    const path = url.replace(/^.*\/api/, '')
    const method = init.method ?? 'GET'
    calls.push({ method, path, body: init.body ? JSON.parse(String(init.body)) : null })
    if (path === '/admin/auth/me') return json({ admin })
    if (path.startsWith('/admin/support/tickets?')) {
      return json({ items: [ticket], total: 1, page: 1, limit: 20, firstResponseHours: 8, counts: { open: 1, pending: 0, resolved: 0, closed: 0, overdue: 1, unassigned: 1, mine: 0 } })
    }
    if (path === '/admin/support/assignees') return json({ assignees: [{ id: '1', name: 'Ana Admin' }] })
    if (path === '/admin/support/tickets/12/messages') return json({ ticket, emailed: true }, 201)
    if (path === '/admin/support/tickets/12') {
      return json({ ticket, messages: [
        { id: '1', author: 'user', authorName: 'Dueña', internal: false, body: 'Desde ayer no abre.', createdAt: '2026-12-09T10:00:00Z' },
        { id: '2', author: 'admin', authorName: 'Ana Admin', internal: true, body: 'Revisar el servidor', createdAt: '2026-12-09T10:05:00Z' },
      ] })
    }
    if (path === '/admin/settings/pricing' && method === 'PUT') return json({ error: 'El tope mensual no puede ser menor que la base de la página modular' }, 400)
    if (path.startsWith('/admin/settings')) return json({ settings })
    return json({ ok: true })
  }))
  return calls
}

function renderAdmin(path: string) {
  render(
    <MotionProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path={`${PATHS.admin}/*`} element={<AdminPage />} />
        </Routes>
      </MemoryRouter>
    </MotionProvider>,
  )
}

describe('soporte y configuración en el panel de BVA', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('la bandeja muestra los atrasados y responde por correo o deja una nota interna', async () => {
    const calls = server()
    renderAdmin(adminUrl('support'))
    const open = await screen.findByRole('button', { name: adminLive.support.openTicket('#000012') }, { timeout: 5000 })
    expect(screen.getByText(/8 h desde que la empresa escribe/)).toBeInTheDocument()
    expect(calls.some((c) => c.path.includes('/admin/support/tickets?') && c.path.includes('status=active'))).toBe(true)
    fireEvent.click(open)

    expect(await screen.findByText('Desde ayer no abre.')).toBeInTheDocument()
    expect(within(screen.getByText('Revisar el servidor').closest('li')!).getByText(adminLive.support.internalTag)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(adminLive.support.message, { exact: false }), { target: { value: 'Ya quedó.' } })
    fireEvent.change(screen.getByLabelText(adminLive.support.after), { target: { value: 'resolved' } })
    fireEvent.click(screen.getByRole('button', { name: adminLive.support.send }))
    expect(await screen.findByText(adminLive.support.sent)).toBeInTheDocument()
    expect(calls).toContainEqual({ method: 'POST', path: '/admin/support/tickets/12/messages', body: { body: 'Ya quedó.', internal: false, status: 'resolved' } })

    fireEvent.click(screen.getByLabelText(adminLive.support.note))
    fireEvent.change(screen.getByLabelText(adminLive.support.message, { exact: false }), { target: { value: 'Llamar mañana' } })
    fireEvent.click(screen.getByRole('button', { name: adminLive.support.saveNote }))
    await waitFor(() => expect(calls).toContainEqual({ method: 'POST', path: '/admin/support/tickets/12/messages', body: { body: 'Llamar mañana', internal: true } }))

    fireEvent.change(screen.getByLabelText(adminLive.support.assigned), { target: { value: '1' } })
    await waitFor(() => expect(calls).toContainEqual({ method: 'PATCH', path: '/admin/support/tickets/12', body: { assignedTo: '1' } }))
  })

  it('la configuración manda los precios sin IVA y muestra el motivo si el servidor los rechaza', async () => {
    const calls = server()
    renderAdmin(adminUrl('settings'))
    const base = await screen.findByLabelText(adminLive.settings.modularBase, { exact: false }, { timeout: 5000 })
    expect(within(base.closest('label')!).getByText(/Con IVA: ₡62 000/)).toBeInTheDocument()
    fireEvent.change(base, { target: { value: '59.900' } })
    expect(base).toHaveValue('59900')
    fireEvent.click(screen.getByRole('button', { name: adminLive.settings.save }))
    expect(await screen.findByText('El tope mensual no puede ser menor que la base de la página modular')).toBeInTheDocument()
    const put = calls.find((c) => c.method === 'PUT' && c.path === '/admin/settings/pricing')
    expect(put?.body).toEqual({ ...DEFAULT_NET_PRICING, modularBase: 59_900 })

    fireEvent.change(screen.getByLabelText(adminLive.settings.hours), { target: { value: '12' } })
    fireEvent.change(screen.getByLabelText(adminLive.settings.notifyEmail), { target: { value: 'soporte@bva.cr' } })
    fireEvent.click(screen.getByRole('button', { name: adminLive.settings.saveSupport }))
    expect(await screen.findByText(adminLive.settings.savedSupport)).toBeInTheDocument()
    expect(calls).toContainEqual({ method: 'PUT', path: '/admin/settings/support', body: { firstResponseHours: 12, notifyEmail: 'soporte@bva.cr' } })
  })
})
