import { describe, expect, it } from 'vitest'
import { formFromRows, rangesFromForm, type DayForm } from './businessHours'

const names = { 0: 'Domingo', 1: 'Lunes', 2: 'Martes', 3: 'Miércoles', 4: 'Jueves', 5: 'Viernes', 6: 'Sábado' }
const day = (patch: Partial<DayForm>): DayForm => ({ weekday: 1, open: true, from1: '08:00', to1: '12:00', from2: '', to2: '', ...patch })

describe('horario de atención', () => {
  it('arma la semana desde las franjas guardadas (lunes primero), con jornada partida y cierre a medianoche', () => {
    const form = formFromRows(
      [
        { id: '1', staffId: null, weekday: 1, opensAt: '13:00', closesAt: '17:00' },
        { id: '2', staffId: null, weekday: 1, opensAt: '08:00', closesAt: '12:00' },
        { id: '3', staffId: null, weekday: 6, opensAt: '22:00', closesAt: '24:00' },
        { id: '4', staffId: '9', weekday: 2, opensAt: '08:00', closesAt: '10:00' },
      ],
      null,
    )
    expect(form[0]).toEqual({ weekday: 1, open: true, from1: '08:00', to1: '12:00', from2: '13:00', to2: '17:00' })
    expect(form[1]!.open).toBe(false)
    expect(form[5]).toMatchObject({ weekday: 6, from1: '22:00', to1: '00:00' })
    expect(form[6]!.weekday).toBe(0)
  })

  it('valida y convierte a franjas: 00:00 de cierre es la medianoche', () => {
    expect(rangesFromForm([day({ from2: '13:00', to2: '17:00' }), day({ weekday: 6, from1: '22:00', to1: '00:00' }), day({ weekday: 0, open: false })], names)).toEqual({
      ranges: [
        { weekday: 1, opensAt: '08:00', closesAt: '12:00' },
        { weekday: 1, opensAt: '13:00', closesAt: '17:00' },
        { weekday: 6, opensAt: '22:00', closesAt: '24:00' },
      ],
    })
    expect(rangesFromForm([day({ to1: '07:00' })], names)).toEqual({ problem: 'Lunes: la hora de cierre debe ser después de la de apertura' })
    expect(rangesFromForm([day({ from2: '11:00', to2: '13:00' })], names)).toEqual({ problem: 'Lunes: la segunda franja debe empezar después de la primera' })
    expect(rangesFromForm([day({ from1: '8' })], names)).toEqual({ problem: 'Lunes: escriba las horas con el formato HH:MM' })
  })
})
