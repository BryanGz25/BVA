import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { useLogisticsRoute } from './useLogisticsRoute'
import { addStop, fetchStops, markStop, reorderStops } from '../services/logisticsService'
import { HttpError } from '../services/httpClient'

vi.mock('../services/logisticsService', () => ({ fetchStops: vi.fn(), addStop: vi.fn(), markStop: vi.fn(), reorderStops: vi.fn() }))
const stops = [
  { id: 1, address: 'Heredia', orderId: null, position: 1, status: 'pending' as const },
  { id: 2, address: 'Cartago', orderId: null, position: 2, status: 'pending' as const },
]
beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(fetchStops).mockResolvedValue({ items: stops })
  vi.mocked(addStop).mockResolvedValue(undefined)
  vi.mocked(markStop).mockResolvedValue(undefined)
  vi.mocked(reorderStops).mockResolvedValue(undefined)
})

it('carga la ruta, reordena y cambia el estado mediante el servicio', async () => {
  const { result } = renderHook(() => useLogisticsRoute(7))
  await waitFor(() => expect(result.current.busy).toBe(false))
  expect(result.current.stops).toEqual(stops)
  await act(() => result.current.move(0, -1))
  expect(reorderStops).not.toHaveBeenCalled()
  await act(() => result.current.move(1, -1))
  expect(reorderStops).toHaveBeenCalledWith(7, [2, 1])
  await act(() => result.current.mark(stops[0], 'delivered'))
  expect(markStop).toHaveBeenCalledWith(7, 1, 'delivered')
})

it('agrega una dirección y limpia los campos solo después de guardar', async () => {
  const { result } = renderHook(() => useLogisticsRoute(7))
  await waitFor(() => expect(result.current.busy).toBe(false))
  act(() => { result.current.setAddress('San José'); result.current.setOrderId('9') })
  await act(() => result.current.add())
  expect(addStop).toHaveBeenCalledWith(7, 'San José', '9')
  expect(result.current.address).toBe('')
  expect(result.current.orderId).toBe('')
})

it('conserva datos al fallar y muestra el error de la API', async () => {
  vi.mocked(addStop).mockRejectedValue(new HttpError('HTTP 404', 404, 'Despacho: no encontrado'))
  const { result } = renderHook(() => useLogisticsRoute(7))
  await waitFor(() => expect(result.current.busy).toBe(false))
  act(() => result.current.setAddress('San José'))
  await act(() => result.current.add())
  expect(result.current.address).toBe('San José')
  expect(result.current.stops).toEqual(stops)
  expect(result.current.error).toBe('Despacho: no encontrado')
  expect(result.current.busy).toBe(false)
})

it('evita escrituras duplicadas mientras hay una petición pendiente', async () => {
  let finish!: () => void
  vi.mocked(markStop).mockImplementation(() => new Promise<void>((resolve) => { finish = resolve }))
  const { result } = renderHook(() => useLogisticsRoute(7))
  await waitFor(() => expect(result.current.busy).toBe(false))
  let pending!: Promise<void>
  act(() => { pending = result.current.mark(stops[0], 'failed') })
  await act(() => result.current.move(0, 1))
  expect(reorderStops).not.toHaveBeenCalled()
  await act(async () => { finish(); await pending })
  expect(result.current.busy).toBe(false)
})
