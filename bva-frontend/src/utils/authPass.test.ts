import { describe, expect, it } from 'vitest'
import { countFilled, passInitials, passStatus, slugTitle } from './authPass'

describe('tarjeta de acceso', () => {
  it('saca las iniciales de un nombre, un identificador o un correo', () => {
    expect(passInitials('Panadería El Sol')).toBe('PS')
    expect(passInitials('cafe-la-esquina')).toBe('CE')
    expect(passInitials('La Casa')).toBe('C')
    expect(passInitials('laura@correo.cr')).toBe('LC')
    expect(passInitials('   ')).toBe('')
  })

  it('convierte el identificador en un título legible', () => {
    expect(slugTitle('hotel-selva-verde')).toBe('Hotel Selva Verde')
    expect(slugTitle('')).toBe('')
  })

  it('cuenta los datos escritos', () => {
    expect(countFilled(['a', ' ', '', true, false])).toBe(2)
  })

  it('el estado del envío manda sobre el avance', () => {
    expect(passStatus('idle', 1, 3)).toBe('idle')
    expect(passStatus('idle', 3, 3)).toBe('ready')
    expect(passStatus('sending', 3, 3)).toBe('sending')
    expect(passStatus('error', 0, 3)).toBe('error')
  })
})
