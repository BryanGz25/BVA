import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useWhatsappInbox } from './useWhatsappInbox'
import { useWhatsappRules } from './useWhatsappRules'
import { HttpError } from '../services/httpClient'
import { panel } from '../content/es'
import * as service from '../services/whatsappService'

vi.mock('../services/whatsappService')
afterEach(() => vi.resetAllMocks())
const text = panel.whatsapp
const message: service.InboxMessage = {
  id: '9', chatId: '50688887777@c.us', text: 'Quiero cambiar mi cita', status: 'review', answered: false,
  handledAt: null, handledBy: null, receivedAt: '2026-12-04T10:00:00Z',
}
const rule: service.WhatsappRule = { id: '2', contains: 'horario', reply: 'Abrimos de 8 a 5.' }

it('la bandeja abre en por atender y cambia de vista desde la primera página', async () => {
  vi.mocked(service.fetchInbox).mockResolvedValue({ items: [message], pages: 2, toAttend: 1 })
  const { result } = renderHook(useWhatsappInbox)
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(service.fetchInbox).toHaveBeenLastCalledWith('attend', 1, expect.any(AbortSignal))
  expect(result.current.toAttend).toBe(1)
  act(() => result.current.setPage(2))
  await waitFor(() => expect(service.fetchInbox).toHaveBeenLastCalledWith('attend', 2, expect.any(AbortSignal)))
  act(() => result.current.setView('handled'))
  await waitFor(() => expect(service.fetchInbox).toHaveBeenLastCalledWith('handled', 1, expect.any(AbortSignal)))
})

it('marca atendido o lo devuelve, y recarga la bandeja', async () => {
  vi.mocked(service.fetchInbox).mockResolvedValue({ items: [message], pages: 1, toAttend: 1 })
  vi.mocked(service.setHandled).mockResolvedValue({})
  const { result } = renderHook(useWhatsappInbox)
  await waitFor(() => expect(result.current.loading).toBe(false))
  await act(() => result.current.mark('9', true))
  expect(service.setHandled).toHaveBeenCalledWith('9', true)
  expect(result.current.action.state).toEqual({ status: 'ok', message: text.handledDone })
  await waitFor(() => expect(service.fetchInbox).toHaveBeenCalledTimes(2))
  await act(() => result.current.mark('9', false))
  expect(result.current.action.state).toEqual({ status: 'ok', message: text.reopenedDone })
})

it('crea, edita y elimina respuestas automáticas (eliminar pide confirmación)', async () => {
  vi.mocked(service.fetchRules).mockResolvedValue({ items: [rule] })
  vi.mocked(service.saveRule).mockResolvedValue({})
  vi.mocked(service.deleteRule).mockResolvedValue(null)
  const { result } = renderHook(useWhatsappRules)
  await waitFor(() => expect(result.current.loading).toBe(false))

  act(() => {
    result.current.setContains(' precio ')
    result.current.setReply(' Desde ₡5 000. ')
  })
  await act(() => result.current.save())
  expect(service.saveRule).toHaveBeenLastCalledWith({ id: undefined, contains: 'precio', reply: 'Desde ₡5 000.' })
  expect(result.current.contains).toBe('')

  act(() => result.current.edit(rule))
  act(() => result.current.setReply('Abrimos de 7 a 6.'))
  await act(() => result.current.save())
  expect(service.saveRule).toHaveBeenLastCalledWith({ id: '2', contains: 'horario', reply: 'Abrimos de 7 a 6.' })
  expect(result.current.action.state).toEqual({ status: 'ok', message: text.rules.updated })

  act(() => result.current.ask(rule))
  expect(service.deleteRule).not.toHaveBeenCalled()
  await act(() => result.current.confirmRemove())
  expect(service.deleteRule).toHaveBeenCalledWith('2')
  expect(result.current.asking).toBeNull()
})

it('una respuesta incompleta no se envía y un error del servidor se muestra', async () => {
  vi.mocked(service.fetchRules).mockResolvedValue({ items: [] })
  vi.mocked(service.saveRule).mockRejectedValue(new HttpError('x', 400, 'Palabra o frase clave: es obligatorio'))
  const { result } = renderHook(useWhatsappRules)
  await waitFor(() => expect(result.current.loading).toBe(false))
  act(() => result.current.setContains('hola'))
  await act(() => result.current.save())
  expect(service.saveRule).not.toHaveBeenCalled()
  act(() => result.current.setReply('¡Hola! ¿En qué le ayudamos?'))
  await act(() => result.current.save())
  expect(result.current.action.state).toEqual({ status: 'error', message: 'Palabra o frase clave: es obligatorio' })
  expect(result.current.contains).toBe('hola')
})
