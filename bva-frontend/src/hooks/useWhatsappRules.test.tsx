import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useWhatsappRules } from './useWhatsappRules'
import { HttpError } from '../services/httpClient'
import { panel } from '../content/es'
import * as service from '../services/whatsappService'

vi.mock('../services/whatsappService')
afterEach(() => vi.resetAllMocks())
const text = panel.whatsapp
const rule: service.WhatsappRule = { id: '2', contains: 'horario', reply: 'Abrimos de 8 a 5.' }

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
