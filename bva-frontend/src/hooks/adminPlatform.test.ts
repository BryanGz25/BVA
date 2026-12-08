import { afterEach, expect, it, vi } from 'vitest'
import { usePlatformNotes } from './usePlatformNotes'
import { useAdminConsents } from './useAdminConsents'
import { usePlatformClients } from './usePlatformClients'
import { adminLive } from '../content/es'
import { mockApi } from '../test/api'
import { act, renderHook, waitFor } from '../test/hook'

afterEach(() => vi.unstubAllGlobals())
const note = { id: '1', tenantId: '7', tenant: 'Empresa', author: null, body: 'Nota original', createdAt: '2026-12-02', updatedAt: '2026-12-02' }
const lastQuery = (api: ReturnType<typeof mockApi>) => new URL(api.to('GET', '/platform/notes?').at(-1)!.url, 'http://x').searchParams

it('filtra las notas y reinicia la pagina', async () => {
  const api = mockApi((method, url) => {
    if (method === 'GET' && url.includes('/platform/notes')) return { body: { items: [note], pages: 3 } }
    return { body: { items: [] } }
  })
  const r = renderHook(() => usePlatformNotes(() => undefined))
  await waitFor(() => expect(r.loading()).toBe(false))
  r.setPage(2)
  await waitFor(() => expect(lastQuery(api).get('page')).toBe('2'))
  r.filter('7')
  await waitFor(() => {
    expect(lastQuery(api).get('page')).toBe('1')
    expect(lastQuery(api).get('tenantId')).toBe('7')
  })
})

it('crea y edita notas, limpia el formulario solo al guardar', async () => {
  let failUpdate = true
  const api = mockApi((method, url) => {
    if (method === 'GET' && url.includes('/platform/notes')) return { body: { items: [note], pages: 1 } }
    if (method === 'GET') return { body: { items: [] } }
    if (method === 'PATCH') return failUpdate ? { status: 500, body: {} } : { body: { note } }
    return { body: { note } }
  })
  const r = renderHook(() => usePlatformNotes(() => undefined))
  await waitFor(() => expect(r.loading()).toBe(false))
  r.setCompany('7')
  r.setBody(' Nueva nota ')
  await act(() => r.save())
  expect(api.to('POST', '/platform/notes')[0]?.body).toEqual({ tenantId: '7', body: 'Nueva nota' })
  expect(r.body()).toBe('')
  r.edit(note)
  r.setBody('Editada')
  await act(() => r.save())
  expect(r.body()).toBe('Editada')
  expect(r.action.state().status).toBe('error')
  failUpdate = false
  await act(() => r.save())
  expect(api.to('PATCH', '/platform/notes/1').at(-1)?.body).toEqual({ body: 'Editada' })
  expect(r.editing()).toBeNull()
})

it('agrupa consentimientos aceptados y rechazados por documento', async () => {
  mockApi(() => ({
    body: {
      items: [
        { document: 'privacy', accepted: true, total: 4 },
        { document: 'privacy', accepted: false, total: 2 },
        { document: 'terms', accepted: true, total: 1 },
      ],
    },
  }))
  const r = renderHook(useAdminConsents)
  await waitFor(() => expect(r.loading()).toBe(false))
  expect(r.totals()).toEqual([
    { document: 'privacy', accepted: 4, rejected: 2 },
    { document: 'terms', accepted: 1, rejected: 0 },
  ])
})

it('permite reintentar una carga fallida de consentimientos', async () => {
  let offline = true
  mockApi(() => (offline ? { status: 500, body: {} } : { body: { items: [] } }))
  const r = renderHook(useAdminConsents)
  await waitFor(() => expect(r.error()).toBe(true))
  offline = false
  r.reload()
  await waitFor(() => expect(r.error()).toBe(false))
  await waitFor(() => expect(r.loading()).toBe(false))
  expect(r.totals()).toEqual([])
})

it('explica el 503 y permite reintentar el agente sin duplicar ejecuciones', async () => {
  let release!: (response: Response) => void
  let mode: 'offline' | 'hold' = 'offline'
  const fetcher = vi.fn(() =>
    mode === 'offline'
      ? Promise.resolve(new Response('{}', { status: 503 }))
      : new Promise<Response>((resolve) => {
          release = resolve
        }),
  )
  vi.stubGlobal('fetch', fetcher)
  const r = renderHook(usePlatformClients)
  await act(() => r.execute())
  expect(r.error()).toBe(adminLive.clients.unconfigured)
  mode = 'hold'
  void r.execute()
  void r.execute()
  expect(fetcher).toHaveBeenCalledTimes(2)
  expect(r.busy()).toBe(true)
  release(new Response(JSON.stringify({ run: { result: 'ok', output: { resumen: 'Listo', clientes: [] }, reviewReason: null, error: null } })))
  await waitFor(() => expect(r.busy()).toBe(false))
  expect(r.run()?.output?.resumen).toBe('Listo')
  expect(r.error()).toBe('')
})
