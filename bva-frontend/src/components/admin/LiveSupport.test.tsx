import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import LiveCompanyUsers from './LiveCompanyUsers'
import LiveAgentRuns from './LiveAgentRuns'
import { adminSupport as text, adminLive } from '../../content/es'

afterEach(() => vi.unstubAllGlobals())
it('confirma envío y desactivación, permite cancelar y muestra errores del servidor', async () => {
  const fetchMock = vi.fn(async (_url: string, init: RequestInit = {}) => new Response(JSON.stringify(
    init.method === 'PATCH' ? { error: 'La empresa debe conservar al menos un dueño activo' }
      : init.method === 'POST' ? { ok: true }
      : { users: [{ id: 4, fullName: 'Ana', email: 'ana@test.cr', role: 'owner', status: 'active', lastLoginAt: null }] },
  ), { status: init.method === 'PATCH' ? 409 : 200 }))
  vi.stubGlobal('fetch', fetchMock)
  render(<LiveCompanyUsers tenantId={7} />)
  fireEvent.click(await screen.findByRole('button', { name: text.sendLink }))
  const changes = () => fetchMock.mock.calls.filter(([, init]) => ['POST', 'PATCH'].includes(init?.method ?? ''))
  expect(changes()).toHaveLength(0)
  fireEvent.click(screen.getByRole('button', { name: text.cancel }))
  expect(changes()).toHaveLength(0)
  fireEvent.click(screen.getByRole('button', { name: text.sendLink }))
  fireEvent.click(screen.getByRole('button', { name: text.confirmTitle }))
  expect(await screen.findByText(text.linkSent)).toBeInTheDocument()
  expect(changes()[0][0]).toContain('/admin/tenants/7/users/4/password-link')
  fireEvent.click(await screen.findByRole('button', { name: text.disable }))
  expect(changes()).toHaveLength(1)
  fireEvent.click(screen.getByRole('button', { name: text.confirmTitle }))
  expect(await screen.findByText('La empresa debe conservar al menos un dueño activo')).toBeInTheDocument()
  expect(JSON.parse(String(changes()[1][1]?.body))).toEqual({ status: 'disabled' })
})
it('envía filtros y cursor, y reinicia la paginación al filtrar', async () => {
  const fetchMock = vi.fn(async (url: string) => new Response(JSON.stringify({ runs: url.includes('before=') ? [] : Array.from({ length: 50 }, (_, index) => ({ id: String(100 - index), tenantId: '7', tenantName: 'Empresa', agent: 'rag', result: 'ok', executedAt: '2026-12-01T12:00:00Z', durationMs: 10 })) })))
  vi.stubGlobal('fetch', fetchMock)
  render(<LiveAgentRuns />)
  await screen.findAllByText('Empresa')
  fireEvent.click(screen.getByRole('button', { name: adminLive.next }))
  await waitFor(() => expect(fetchMock.mock.calls.at(-1)?.[0]).toContain('before=51'))
  fireEvent.change(screen.getByLabelText(text.tenantFilter), { target: { value: '7' } })
  await waitFor(() => expect(fetchMock.mock.calls.at(-1)?.[0]).toContain('tenantId=7'))
  expect(fetchMock.mock.calls.at(-1)?.[0]).not.toContain('before=')
  fireEvent.change(screen.getByLabelText(text.agentFilter), { target: { value: 'rag' } })
  fireEvent.change(screen.getByLabelText(text.resultFilter), { target: { value: 'error' } })
  await waitFor(() => expect(fetchMock.mock.calls.at(-1)?.[0]).toContain('result=error'))
  expect(fetchMock.mock.calls.at(-1)?.[0]).toContain('agent=rag')
})
