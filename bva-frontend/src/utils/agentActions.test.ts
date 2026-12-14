import { describe, expect, it } from 'vitest'
import { doneMode, isInvoice, usable, whatsappItems } from './agentActions'

describe('acciones con el resultado de un agente', () => {
  it('saca los mensajes de WhatsApp de cada agente', () => {
    const citas = whatsappItems('citas', { mensajes: [{ cliente: 'Ana', telefono: '88881234', mensaje: 'Hola Ana' }] })
    expect(citas).toEqual([{ key: '0', who: 'Ana', detail: '', text: 'Hola Ana', phone: '88881234' }])
    expect(whatsappItems('cobros', { recordatorios: [{ cliente: 'Luis', tono: 'firme', mensaje: 'Pago' }] })[0]).toMatchObject({ who: 'Luis', phone: null })
    expect(whatsappItems('ventas', { seguimientos: [{ nombre: 'Eva', prioridad: 'alta', siguientePaso: 'Llamar', mensaje: 'Hola' }] })).toHaveLength(1)
    expect(whatsappItems('atencion', { respuesta: 'Con gusto' })).toEqual([{ key: '0', who: '', detail: '', text: 'Con gusto', phone: null }])
    expect(whatsappItems('redes', { publicaciones: [] })).toEqual([])
    expect(whatsappItems('citas', null)).toEqual([])
  })

  it('marca lo ya hecho por elemento', () => {
    const done = [{ id: '1', runId: '9', action: 'whatsapp' as const, itemKey: '2', mode: 'link', ref: null, createdAt: '' }]
    expect(doneMode(done, 'whatsapp', '2')).toBe('link')
    expect(doneMode(done, 'whatsapp', '0')).toBeNull()
    expect(doneMode(done, 'social_drafts')).toBeNull()
  })

  it('lo que quedó en revisión no se usa hasta aprobarlo', () => {
    expect(usable({ result: 'ok', output: {} })).toBe(true)
    expect(usable({ result: 'revisar', output: {} })).toBe(false)
    expect(usable({ result: 'revisar', output: {}, approvedAt: '2026-12-14' })).toBe(true)
    expect(usable({ result: 'error', output: {} })).toBe(false)
    expect(usable({ result: 'ok' })).toBe(false)
    expect(isInvoice({ esFactura: true })).toBe(true)
    expect(isInvoice({ esFactura: false })).toBe(false)
  })
})
