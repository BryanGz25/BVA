import { describe, expect, it } from 'vitest'
import { formatDay, labelOf, statusOf } from './clientFormat'

describe('formato del panel del cliente', () => {
  it('una fecha sin hora no se corre de día', () => {
    expect(formatDay('2026-12-04')).toMatch(/^4 dic/)
  })

  it('valores vacíos o inválidos se muestran como guion', () => {
    expect(formatDay(null)).toBe('—')
    expect(formatDay('no-es-fecha')).toBe('—')
    expect(labelOf(null)).toBe('—')
  })

  it('traduce canales y estados, con el género correcto para "cancelado"', () => {
    expect(labelOf('whatsapp')).toBe('WhatsApp')
    expect(labelOf('cabin')).toBe('Cabaña')
    expect(statusOf('checked_in', 'bookings')).toBe('Hospedado')
    expect(statusOf('cancelled', 'bookings')).toBe('Cancelada')
    expect(statusOf('cancelled', 'orders')).toBe('Cancelado')
  })
})
