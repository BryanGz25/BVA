import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useLogisticsRoute } from './useLogisticsRoute'
import { mockApi } from '../test/api'
import { act, renderHook, waitFor } from '../test/hook'

const stops = [
  { id: 1, address: 'Heredia', orderId: null, position: 1, status: 'pending' as const },
  { id: 2, address: 'Cartago', orderId: null, position: 2, status: 'pending' as const },
]
let failAdd = false
let holdMark: Promise<void> | null = null
let api: ReturnType<typeof mockApi>

beforeEach(() => {
  failAdd = false
  holdMark = null
  api = mockApi((method) => {
    if (method === 'GET') return { body: { items: stops } }
    if (method === 'POST' && failAdd) return { status: 404, body: { error: 'Despacho: no encontrado' } }
    return undefined
  })
})
afterEach(() => vi.unstubAllGlobals())

it('carga la ruta, reordena y cambia el estado mediante el servicio', async () => {
  const r = renderHook(() => useLogisticsRoute(() => 7))
  await waitFor(() => expect(r.busy()).toBe(false))
  expect(r.stops()).toEqual(stops)
  await act(() => r.move(0, -1))
  expect(api.to('PATCH', '/reorder')).toHaveLength(0)
  await act(() => r.move(1, -1))
  expect(api.to('PATCH', '/dispatches/7/stops/reorder')[0]?.body).toEqual({ ids: [2, 1] })
  await act(() => r.mark(stops[0], 'delivered'))
  expect(api.to('PATCH', '/dispatches/7/stops/1')[0]?.body).toEqual({ status: 'delivered' })
})

it('agrega una dirección y limpia los campos solo después de guardar', async () => {
  const r = renderHook(() => useLogisticsRoute(() => 7))
  await waitFor(() => expect(r.busy()).toBe(false))
  r.address.set('San José')
  r.orderId.set('9')
  await act(() => r.add())
  expect(api.to('POST', '/dispatches/7/stops')[0]?.body).toEqual({ address: 'San José', orderId: '9' })
  expect(r.address()).toBe('')
  expect(r.orderId()).toBe('')
})

it('conserva datos al fallar y muestra el error de la API', async () => {
  failAdd = true
  const r = renderHook(() => useLogisticsRoute(() => 7))
  await waitFor(() => expect(r.busy()).toBe(false))
  r.address.set('San José')
  await act(() => r.add())
  expect(r.address()).toBe('San José')
  expect(r.stops()).toEqual(stops)
  expect(r.error()).toBe('Despacho: no encontrado')
  expect(r.busy()).toBe(false)
})

it('evita escrituras duplicadas mientras hay una petición pendiente', async () => {
  let finish!: () => void
  holdMark = new Promise<void>((resolve) => {
    finish = resolve
  })
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_input: unknown, init?: RequestInit) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      if (method === 'PATCH') await holdMark
      return new Response(method === 'GET' ? JSON.stringify({ items: stops }) : null, { status: 200 })
    }),
  )
  const r = renderHook(() => useLogisticsRoute(() => 7))
  await waitFor(() => expect(r.busy()).toBe(false))
  const pending = r.mark(stops[0], 'failed')
  await act(() => r.move(0, 1))
  const patches = vi.mocked(fetch).mock.calls.filter(([, init]) => init?.method === 'PATCH')
  expect(patches).toHaveLength(1)
  finish()
  await act(() => pending)
  expect(r.busy()).toBe(false)
})
