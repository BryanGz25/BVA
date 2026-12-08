import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useTenantFiles } from './useTenantFiles'
import { panel } from '../content/es'
import type { TenantFile } from '../services/filesService'
import { mockApi } from '../test/api'
import { act, renderHook, waitFor } from '../test/hook'

const text = panel.files
const file: TenantFile = { id: '3', name: 'factura.pdf', mimeType: 'application/pdf', sizeBytes: 2048, uploadedBy: 'Dueña', createdAt: '2026-12-04T10:00:00Z' }
const pdf = (name = 'nueva.pdf', size = 10) => new File(['%PDF-'.padEnd(size, 'x')], name, { type: 'application/pdf' })
let rejectUpload: string | null = null

function serve() {
  return mockApi((method, url) => {
    if (method === 'GET' && url.includes('/download')) return { body: '%PDF-' }
    if (method === 'GET') return { body: { items: [file], pages: 1 } }
    if (method === 'POST' && rejectUpload) return { status: 409, body: { error: rejectUpload } }
    return undefined
  })
}
beforeEach(() => {
  rejectUpload = null
})
afterEach(() => vi.unstubAllGlobals())

it('sube el archivo en base64 y vuelve a la primera página', async () => {
  const api = serve()
  const r = renderHook(() => useTenantFiles(() => 'agent'))
  await waitFor(() => expect(r.loading()).toBe(false))
  await act(() => r.upload(pdf()))
  const sent = api.to('POST', '/files')[0]!.body as { name: string; contentBase64: string }
  expect(sent.name).toBe('nueva.pdf')
  expect(atob(sent.contentBase64)).toMatch(/^%PDF-/)
  expect(r.action.state()).toEqual({ status: 'ok', message: text.uploaded('nueva.pdf') })
  await waitFor(() => expect(api.to('GET', '/files?')).toHaveLength(2))
})

it('no envía un archivo inválido y explica por qué', async () => {
  const api = serve()
  const r = renderHook(() => useTenantFiles(() => 'owner'))
  await waitFor(() => expect(r.loading()).toBe(false))
  await act(() => r.upload(new File(['MZ'], 'programa.exe')))
  expect(r.action.state()).toEqual({ status: 'error', message: text.problems.type })
  expect(api.to('POST', '/files')).toHaveLength(0)
})

it('muestra el motivo que da la API al rechazar la subida', async () => {
  rejectUpload = 'Su empresa llegó al cupo de archivos; elimine algunos'
  serve()
  const r = renderHook(() => useTenantFiles(() => 'owner'))
  await waitFor(() => expect(r.loading()).toBe(false))
  await act(() => r.upload(pdf()))
  expect(r.action.state()).toEqual({ status: 'error', message: rejectUpload })
})

it('el auditor no puede subir ni descargar', async () => {
  const api = serve()
  const r = renderHook(() => useTenantFiles(() => 'viewer'))
  await waitFor(() => expect(r.loading()).toBe(false))
  await act(() => r.upload(pdf()))
  await act(() => r.download(file))
  expect(api.to('POST', '/files')).toHaveLength(0)
  expect(api.to('GET', '/download')).toHaveLength(0)
})

it('descarga el archivo con su nombre', async () => {
  const api = serve()
  Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:prueba'), revokeObjectURL: vi.fn() })
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  const r = renderHook(() => useTenantFiles(() => 'admin'))
  await waitFor(() => expect(r.loading()).toBe(false))
  await act(() => r.download(file))
  expect(api.to('GET', '/files/3/download')).toHaveLength(1)
  expect(click).toHaveBeenCalled()
  expect(r.downloading()).toBeNull()
  click.mockRestore()
})

it('borra solo después de confirmar y recarga la lista', async () => {
  const api = serve()
  const r = renderHook(() => useTenantFiles(() => 'owner'))
  await waitFor(() => expect(r.loading()).toBe(false))
  r.ask(file)
  expect(r.asking()).toEqual(file)
  expect(api.to('DELETE', '/files')).toHaveLength(0)
  await act(() => r.confirmRemove())
  expect(api.to('DELETE', '/files/3')).toHaveLength(1)
  expect(r.asking()).toBeNull()
  expect(r.action.state()).toEqual({ status: 'ok', message: text.removed('factura.pdf') })
})
