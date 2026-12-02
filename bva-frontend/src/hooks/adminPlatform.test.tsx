import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { usePlatformNotes } from './usePlatformNotes'
import { useAdminConsents } from './useAdminConsents'
import { usePlatformClients } from './usePlatformClients'
import { HttpError } from '../services/httpClient'
import { adminLive } from '../content/es'
import * as notes from '../services/platformNotesService'
import * as consents from '../services/adminConsentsService'
import * as clients from '../services/platformClientsService'
vi.mock('../services/platformNotesService')
vi.mock('../services/adminConsentsService')
vi.mock('../services/platformClientsService')
afterEach(() => vi.resetAllMocks())
const note: notes.PlatformNote = {
  id: '1',
  tenantId: '7',
  tenant: 'Empresa',
  author: null,
  body: 'Nota original',
  createdAt: '2026-12-02',
  updatedAt: '2026-12-02',
}
it('filtra las notas y reinicia la pagina', async () => {
  vi.mocked(notes.fetchPlatformNotes).mockResolvedValue({ items: [note], pages: 3 })
  const { result } = renderHook(usePlatformNotes)
  await waitFor(() => expect(result.current.loading).toBe(false))
  act(() => result.current.setPage(2))
  await waitFor(() =>
    expect(notes.fetchPlatformNotes).toHaveBeenLastCalledWith('', 2, expect.any(AbortSignal)),
  )
  act(() => result.current.filter('7'))
  await waitFor(() =>
    expect(notes.fetchPlatformNotes).toHaveBeenLastCalledWith('7', 1, expect.any(AbortSignal)),
  )
})
it('crea y edita notas, limpia el formulario solo al guardar', async () => {
  vi.mocked(notes.fetchPlatformNotes).mockResolvedValue({ items: [note], pages: 1 })
  vi.mocked(notes.createPlatformNote).mockResolvedValue({ note })
  vi.mocked(notes.updatePlatformNote).mockRejectedValue(new HttpError('error', 500))
  const { result } = renderHook(usePlatformNotes)
  await waitFor(() => expect(result.current.loading).toBe(false))
  act(() => {
    result.current.setCompany('7')
    result.current.setBody(' Nueva nota ')
  })
  await act(() => result.current.save())
  expect(notes.createPlatformNote).toHaveBeenCalledWith('7', 'Nueva nota')
  expect(result.current.body).toBe('')
  act(() => result.current.edit(note))
  act(() => result.current.setBody('Editada'))
  await act(() => result.current.save())
  expect(result.current.body).toBe('Editada')
  expect(result.current.action.state.status).toBe('error')
  vi.mocked(notes.updatePlatformNote).mockResolvedValue({ note })
  await act(() => result.current.save())
  expect(notes.updatePlatformNote).toHaveBeenLastCalledWith('1', 'Editada')
  expect(result.current.editing).toBeNull()
})
it('agrupa consentimientos aceptados y rechazados por documento', async () => {
  vi.mocked(consents.fetchConsentSummary).mockResolvedValue({
    items: [
      { document: 'privacy', accepted: true, total: 4 },
      { document: 'privacy', accepted: false, total: 2 },
      { document: 'terms', accepted: true, total: 1 },
    ],
  })
  const { result } = renderHook(useAdminConsents)
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.totals).toEqual([
    { document: 'privacy', accepted: 4, rejected: 2 },
    { document: 'terms', accepted: 1, rejected: 0 },
  ])
})
it('permite reintentar una carga fallida de consentimientos', async () => {
  vi.mocked(consents.fetchConsentSummary)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue({ items: [] })
  const { result } = renderHook(useAdminConsents)
  await waitFor(() => expect(result.current.error).toBe(true))
  act(() => result.current.reload())
  await waitFor(() => expect(result.current.error).toBe(false))
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.totals).toEqual([])
})
it('explica el 503 y permite reintentar el agente sin duplicar ejecuciones', async () => {
  vi.mocked(clients.runPlatformClients).mockRejectedValueOnce(new HttpError('offline', 503))
  const { result } = renderHook(usePlatformClients)
  await act(() => result.current.execute())
  expect(result.current.error).toBe(adminLive.clients.unconfigured)
  let finish!: (run: clients.ClientRun) => void
  vi.mocked(clients.runPlatformClients).mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve
      }),
  )
  act(() => {
    void result.current.execute()
    void result.current.execute()
  })
  expect(clients.runPlatformClients).toHaveBeenCalledTimes(2)
  expect(result.current.busy).toBe(true)
  await act(async () =>
    finish({
      result: 'ok',
      output: { resumen: 'Listo', clientes: [] },
      reviewReason: null,
      error: null,
    }),
  )
  expect(result.current.run?.output?.resumen).toBe('Listo')
  expect(result.current.error).toBe('')
  expect(result.current.busy).toBe(false)
})
