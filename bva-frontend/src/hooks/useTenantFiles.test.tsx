import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useTenantFiles } from './useTenantFiles'
import { HttpError } from '../services/httpClient'
import { panel } from '../content/es'
import * as service from '../services/filesService'

vi.mock('../services/filesService')
const text = panel.files
const file: service.TenantFile = { id: '3', name: 'factura.pdf', mimeType: 'application/pdf', sizeBytes: 2048, uploadedBy: 'Dueña', createdAt: '2026-12-04T10:00:00Z' }
const pdf = (name = 'nueva.pdf', size = 10) => new File(['%PDF-'.padEnd(size, 'x')], name, { type: 'application/pdf' })

beforeEach(() => vi.mocked(service.fetchFiles).mockResolvedValue({ items: [file], pages: 1 }))
afterEach(() => vi.resetAllMocks())

it('sube el archivo en base64 y vuelve a la primera página', async () => {
  vi.mocked(service.uploadFile).mockResolvedValue({})
  const { result } = renderHook(() => useTenantFiles('agent'))
  await waitFor(() => expect(result.current.loading).toBe(false))
  await act(() => result.current.upload(pdf()))
  const [name, content] = vi.mocked(service.uploadFile).mock.calls[0]!
  expect(name).toBe('nueva.pdf')
  expect(atob(content)).toMatch(/^%PDF-/)
  expect(result.current.action.state).toEqual({ status: 'ok', message: text.uploaded('nueva.pdf') })
  await waitFor(() => expect(service.fetchFiles).toHaveBeenCalledTimes(2))
})

it('no envía un archivo inválido y explica por qué', async () => {
  const { result } = renderHook(() => useTenantFiles('owner'))
  await waitFor(() => expect(result.current.loading).toBe(false))
  await act(() => result.current.upload(new File(['MZ'], 'programa.exe')))
  expect(result.current.action.state).toEqual({ status: 'error', message: text.problems.type })
  expect(service.uploadFile).not.toHaveBeenCalled()
})

it('muestra el motivo que da la API al rechazar la subida', async () => {
  vi.mocked(service.uploadFile).mockRejectedValue(new HttpError('x', 409, 'Su empresa llegó al cupo de archivos; elimine algunos'))
  const { result } = renderHook(() => useTenantFiles('owner'))
  await waitFor(() => expect(result.current.loading).toBe(false))
  await act(() => result.current.upload(pdf()))
  expect(result.current.action.state).toEqual({ status: 'error', message: 'Su empresa llegó al cupo de archivos; elimine algunos' })
})

it('el auditor no puede subir ni descargar', async () => {
  const { result } = renderHook(() => useTenantFiles('viewer'))
  await waitFor(() => expect(result.current.loading).toBe(false))
  await act(() => result.current.upload(pdf()))
  await act(() => result.current.download(file))
  expect(service.uploadFile).not.toHaveBeenCalled()
  expect(service.downloadFile).not.toHaveBeenCalled()
})

it('descarga el archivo con su nombre', async () => {
  vi.mocked(service.downloadFile).mockResolvedValue(new Blob(['%PDF-']))
  const createUrl = vi.fn(() => 'blob:prueba')
  Object.assign(URL, { createObjectURL: createUrl, revokeObjectURL: vi.fn() })
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  const { result } = renderHook(() => useTenantFiles('admin'))
  await waitFor(() => expect(result.current.loading).toBe(false))
  await act(() => result.current.download(file))
  expect(service.downloadFile).toHaveBeenCalledWith('3')
  expect(click).toHaveBeenCalled()
  expect(result.current.downloading).toBeNull()
  click.mockRestore()
})

it('borra solo después de confirmar y recarga la lista', async () => {
  vi.mocked(service.deleteFile).mockResolvedValue(null)
  const { result } = renderHook(() => useTenantFiles('owner'))
  await waitFor(() => expect(result.current.loading).toBe(false))
  act(() => result.current.ask(file))
  expect(result.current.asking).toEqual(file)
  expect(service.deleteFile).not.toHaveBeenCalled()
  await act(() => result.current.confirmRemove())
  expect(service.deleteFile).toHaveBeenCalledWith('3')
  expect(result.current.asking).toBeNull()
  expect(result.current.action.state).toEqual({ status: 'ok', message: text.removed('factura.pdf') })
})
