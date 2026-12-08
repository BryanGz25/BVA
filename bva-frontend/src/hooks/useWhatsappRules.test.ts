import { afterEach, expect, it, vi } from 'vitest'
import { useWhatsappRules } from './useWhatsappRules'
import { panel } from '../content/es'
import type { WhatsappRule } from '../services/whatsappService'
import { mockApi } from '../test/api'
import { act, renderHook, waitFor } from '../test/hook'

afterEach(() => vi.unstubAllGlobals())
const text = panel.whatsapp
const rule: WhatsappRule = { id: '2', contains: 'horario', reply: 'Abrimos de 8 a 5.' }

it('crea, edita y elimina respuestas automáticas (eliminar pide confirmación)', async () => {
  const api = mockApi((method) => (method === 'GET' ? { body: { items: [rule] } } : { body: {} }))
  const r = renderHook(useWhatsappRules)
  await waitFor(() => expect(r.loading()).toBe(false))

  r.contains.set(' precio ')
  r.reply.set(' Desde ₡5 000. ')
  await act(() => r.save())
  expect(api.to('POST', '/waha/rules').at(-1)?.body).toEqual({ contains: 'precio', reply: 'Desde ₡5 000.' })
  expect(r.contains()).toBe('')

  r.edit(rule)
  r.reply.set('Abrimos de 7 a 6.')
  await act(() => r.save())
  expect(api.to('PATCH', '/waha/rules/2').at(-1)?.body).toEqual({ contains: 'horario', reply: 'Abrimos de 7 a 6.' })
  expect(r.action.state()).toEqual({ status: 'ok', message: text.rules.updated })

  r.ask(rule)
  expect(api.to('DELETE', '/waha/rules')).toHaveLength(0)
  await act(() => r.confirmRemove())
  expect(api.to('DELETE', '/waha/rules/2')).toHaveLength(1)
  expect(r.asking()).toBeNull()
})

it('una respuesta incompleta no se envía y un error del servidor se muestra', async () => {
  const api = mockApi((method) =>
    method === 'GET' ? { body: { items: [] } } : { status: 400, body: { error: 'Palabra o frase clave: es obligatorio' } },
  )
  const r = renderHook(useWhatsappRules)
  await waitFor(() => expect(r.loading()).toBe(false))
  r.contains.set('hola')
  await act(() => r.save())
  expect(api.to('POST', '/waha/rules')).toHaveLength(0)
  r.reply.set('¡Hola! ¿En qué le ayudamos?')
  await act(() => r.save())
  expect(r.action.state()).toEqual({ status: 'error', message: 'Palabra o frase clave: es obligatorio' })
  expect(r.contains()).toBe('hola')
})
