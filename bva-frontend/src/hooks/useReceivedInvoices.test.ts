import { afterEach, expect, it, vi } from 'vitest'
import { useReceivedInvoices } from './useReceivedInvoices'
import { adminLive } from '../content/es'
import type { ReceivedInvoice } from '../services/receivedInvoicesService'
import { mockApi } from '../test/api'
import { act, renderHook, waitFor } from '../test/hook'

afterEach(() => vi.unstubAllGlobals())

const pdf: ReceivedInvoice = {
  id: '4', format: 'pdf', issuer: null, taxId: null, number: null, issuedAt: null, total: null, currency: null,
  status: 'pending', receivedAt: '2026-12-04T10:00:00Z', reviewer: null, reviewedAt: null, hasText: true,
}
const lastList = (api: ReturnType<typeof mockApi>) => new URL(api.to('GET', '/platform/invoices?').at(-1)!.url, 'http://x')

function serve(failReview = false) {
  return mockApi((method, url) => {
    if (method === 'GET' && url.includes('/platform/invoices/4')) return { body: { invoice: { ...pdf, text: 'Factura de prueba' } } }
    if (method === 'GET') return { body: { items: [pdf], pages: 3 } }
    if (method === 'PATCH') return failReview ? { status: 400, body: { error: 'Estado no válido' } } : { body: {} }
    return undefined
  })
}

it('abre en pendientes y al cambiar el filtro vuelve a la primera página', async () => {
  const api = serve()
  const r = renderHook(() => useReceivedInvoices(() => undefined))
  await waitFor(() => expect(r.loading()).toBe(false))
  expect(lastList(api).searchParams.get('status')).toBe('pending')
  expect(lastList(api).searchParams.get('page')).toBe('1')
  r.setPage(2)
  await waitFor(() => expect(lastList(api).searchParams.get('page')).toBe('2'))
  r.setStatus('')
  await waitFor(() => expect(lastList(api).searchParams.get('page')).toBe('1'))
  expect(lastList(api).searchParams.has('status')).toBe(false)
})

it('respeta el filtro con que se abre y descarta uno desconocido', async () => {
  serve()
  const r = renderHook(() => useReceivedInvoices(() => 'reviewed'))
  await waitFor(() => expect(r.loading()).toBe(false))
  expect(r.status()).toBe('reviewed')
  const other = renderHook(() => useReceivedInvoices(() => 'otra-cosa'))
  await waitFor(() => expect(other.loading()).toBe(false))
  expect(other.status()).toBe('pending')
})

it('abre y cierra el texto del PDF pidiéndolo solo al abrir', async () => {
  const api = serve()
  const r = renderHook(() => useReceivedInvoices(() => undefined))
  await waitFor(() => expect(r.loading()).toBe(false))
  await act(() => r.toggleText('4'))
  expect(r.open()).toEqual({ id: '4', text: 'Factura de prueba' })
  await act(() => r.toggleText('4'))
  expect(r.open()).toBeNull()
  expect(api.to('GET', '/platform/invoices/4')).toHaveLength(1)
})

it('marca la factura, recarga la lista y muestra el motivo si falla', async () => {
  const api = serve()
  const r = renderHook(() => useReceivedInvoices(() => undefined))
  await waitFor(() => expect(r.loading()).toBe(false))
  const lists = api.to('GET', '/platform/invoices?').length
  await act(() => r.review('4', 'reviewed'))
  expect(api.to('PATCH', '/platform/invoices/4')[0]?.body).toEqual({ status: 'reviewed' })
  expect(r.action.state()).toEqual({ status: 'ok', message: adminLive.invoices.done.reviewed })
  await waitFor(() => expect(api.to('GET', '/platform/invoices?').length).toBeGreaterThan(lists))

  serve(true)
  await act(() => r.review('4', 'discarded'))
  expect(r.action.state().status).toBe('error')
})
