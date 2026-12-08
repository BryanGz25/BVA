import { afterEach, expect, it, vi } from 'vitest'
import { LiveCompanyUsers } from './live-company-users'
import { LiveAgentRuns } from './live-agent-runs'
import { adminSupport as text, adminLive } from '../../content/es'
import { click, findByRole, findByText, render, screen, type, waitFor } from '../../test/render'

afterEach(() => vi.unstubAllGlobals())
it('confirma envío y desactivación, permite cancelar y muestra errores del servidor', async () => {
  const fetchMock = vi.fn(async (_url: string, init: RequestInit = {}) => new Response(JSON.stringify(
    init.method === 'PATCH' ? { error: 'La empresa debe conservar al menos un dueño activo' }
      : init.method === 'POST' ? { ok: true }
      : { users: [{ id: 4, fullName: 'Ana', email: 'ana@test.cr', role: 'owner', status: 'active', lastLoginAt: null }] },
  ), { status: init.method === 'PATCH' ? 409 : 200 }))
  vi.stubGlobal('fetch', fetchMock)
  await render(LiveCompanyUsers, { tenantId: 7 })
  await click(await findByRole('button', { name: text.sendLink }))
  const changes = () => fetchMock.mock.calls.filter(([, init]) => ['POST', 'PATCH'].includes(init?.method ?? ''))
  expect(changes()).toHaveLength(0)
  await click(screen.getByRole('button', { name: text.cancel }))
  expect(changes()).toHaveLength(0)
  await click(screen.getByRole('button', { name: text.sendLink }))
  await click(screen.getByRole('button', { name: text.confirmTitle }))
  expect(await findByText(text.linkSent)).toBeInTheDocument()
  expect(changes()[0]![0]).toContain('/admin/tenants/7/users/4/password-link')
  await click(await findByRole('button', { name: text.disable }))
  expect(changes()).toHaveLength(1)
  await click(screen.getByRole('button', { name: text.confirmTitle }))
  expect(await findByText('La empresa debe conservar al menos un dueño activo')).toBeInTheDocument()
  expect(JSON.parse(String(changes()[1]![1]?.body))).toEqual({ status: 'disabled' })
})
it('envía filtros y cursor, y reinicia la paginación al filtrar', async () => {
  const fetchMock = vi.fn(async (url: string) => new Response(JSON.stringify({ runs: url.includes('before=') ? [] : Array.from({ length: 50 }, (_, index) => ({ id: String(100 - index), tenantId: '7', tenantName: 'Empresa', agent: 'rag', result: 'ok', executedAt: '2026-12-01T12:00:00Z', durationMs: 10 })) })))
  vi.stubGlobal('fetch', fetchMock)
  await render(LiveAgentRuns)
  await waitFor(() => expect(screen.getAllByText('Empresa').length).toBeGreaterThan(0))
  const last = () => String(fetchMock.mock.calls.at(-1)?.[0])
  await click(screen.getByRole('button', { name: adminLive.next }))
  await waitFor(() => expect(last()).toContain('before=51'))
  await type(screen.getByLabelText(text.tenantFilter), '7')
  await waitFor(() => expect(last()).toContain('tenantId=7'))
  expect(last()).not.toContain('before=')
  await type(screen.getByLabelText(text.agentFilter), 'rag')
  await type(screen.getByLabelText(text.resultFilter), 'error')
  await waitFor(() => expect(last()).toContain('result=error'))
  expect(last()).toContain('agent=rag')
})
