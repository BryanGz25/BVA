import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useReceivedInvoices } from './useReceivedInvoices'
import { HttpError } from '../services/httpClient'
import { adminLive } from '../content/es'
import * as service from '../services/receivedInvoicesService'

vi.mock('../services/receivedInvoicesService')
afterEach(() => vi.resetAllMocks())

const pdf: service.ReceivedInvoice = {
  id: '4', format: 'pdf', issuer: null, taxId: null, number: null, issuedAt: null, total: null, currency: null,
  status: 'pending', receivedAt: '2026-12-04T10:00:00Z', reviewer: null, reviewedAt: null, hasText: true,
}

it('abre en pendientes y al cambiar el filtro vuelve a la primera página', async () => {
  vi.mocked(service.fetchReceivedInvoices).mockResolvedValue({ items: [pdf], pages: 3 })
  const { result } = renderHook(() => useReceivedInvoices())
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(service.fetchReceivedInvoices).toHaveBeenLastCalledWith('pending', 1, expect.any(AbortSignal))
  act(() => result.current.setPage(2))
  await waitFor(() => expect(service.fetchReceivedInvoices).toHaveBeenLastCalledWith('pending', 2, expect.any(AbortSignal)))
  act(() => result.current.setStatus(''))
  await waitFor(() => expect(service.fetchReceivedInvoices).toHaveBeenLastCalledWith('', 1, expect.any(AbortSignal)))
})

it('respeta el filtro con que se abre y descarta uno desconocido', async () => {
  vi.mocked(service.fetchReceivedInvoices).mockResolvedValue({ items: [], pages: 1 })
  const { result } = renderHook(() => useReceivedInvoices('reviewed'))
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.status).toBe('reviewed')
  const other = renderHook(() => useReceivedInvoices('otra-cosa'))
  await waitFor(() => expect(other.result.current.loading).toBe(false))
  expect(other.result.current.status).toBe('pending')
})

it('abre y cierra el texto del PDF pidiéndolo solo al abrir', async () => {
  vi.mocked(service.fetchReceivedInvoices).mockResolvedValue({ items: [pdf], pages: 1 })
  vi.mocked(service.fetchReceivedInvoice).mockResolvedValue({ ...pdf, text: 'Factura de prueba' })
  const { result } = renderHook(() => useReceivedInvoices())
  await waitFor(() => expect(result.current.loading).toBe(false))
  await act(() => result.current.toggleText('4'))
  expect(result.current.open).toEqual({ id: '4', text: 'Factura de prueba' })
  await act(() => result.current.toggleText('4'))
  expect(result.current.open).toBeNull()
  expect(service.fetchReceivedInvoice).toHaveBeenCalledTimes(1)
})

it('marca la factura, recarga la lista y muestra el motivo si falla', async () => {
  vi.mocked(service.fetchReceivedInvoices).mockResolvedValue({ items: [pdf], pages: 1 })
  vi.mocked(service.reviewReceivedInvoice).mockResolvedValue({})
  const { result } = renderHook(() => useReceivedInvoices())
  await waitFor(() => expect(result.current.loading).toBe(false))
  const calls = vi.mocked(service.fetchReceivedInvoices).mock.calls.length
  await act(() => result.current.review('4', 'reviewed'))
  expect(service.reviewReceivedInvoice).toHaveBeenCalledWith('4', 'reviewed')
  expect(result.current.action.state).toEqual({ status: 'ok', message: adminLive.invoices.done.reviewed })
  await waitFor(() => expect(vi.mocked(service.fetchReceivedInvoices).mock.calls.length).toBeGreaterThan(calls))

  vi.mocked(service.reviewReceivedInvoice).mockRejectedValue(new HttpError('Estado no válido', 400, 'Estado no válido'))
  await act(() => result.current.review('4', 'discarded'))
  expect(result.current.action.state.status).toBe('error')
})
