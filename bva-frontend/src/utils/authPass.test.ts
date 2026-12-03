import { describe, expect, it } from 'vitest'
import { countFilled, greetName, litStages, passInitials, passStatus, slugTitle } from './authPass'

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

describe('panel que se enciende', () => {
  it('enciende una parte por cada tercio de datos y todas al entrar', () => {
    expect(litStages({ filled: 0, total: 3, status: 'idle' })).toBe(0)
    expect(litStages({ filled: 1, total: 3, status: 'idle' })).toBe(1)
    expect(litStages({ filled: 3, total: 3, status: 'ready' })).toBe(3)
    // Equipo BVA: dos datos; registro: seis.
    expect(litStages({ filled: 1, total: 2, status: 'idle' })).toBe(1)
    expect(litStages({ filled: 4, total: 6, status: 'idle' })).toBe(2)
    expect(litStages({ filled: 0, total: 3, status: 'ok' })).toBe(3)
    expect(litStages({ filled: 0, total: 0, status: 'idle' })).toBe(0)
  })
})

describe('saludo del panel', () => {
  it('saluda por el nombre o por la parte del correo antes de la arroba', () => {
    expect(greetName('Ana Rojas', 'Su usuario')).toBe('Ana Rojas')
    expect(greetName('ana@cafe.cr', 'Su usuario')).toBe('ana')
    expect(greetName('Su usuario', 'Su usuario')).toBe('')
  })
})
