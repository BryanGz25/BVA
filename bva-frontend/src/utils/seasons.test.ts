import { describe, expect, it } from 'vitest'
import { nthWeekday, resolveDecor, seasonFor, toDecorMode } from './seasons'

/** Mediodía en Costa Rica (UTC-6) de un día, para no depender de la zona del equipo. */
const day = (iso: string) => new Date(`${iso}T18:00:00Z`)

describe('seasons', () => {
  it('el calendario de Costa Rica elige la festividad del día', () => {
    expect(seasonFor(day('2026-09-01'))).toBe('patrias')
    expect(seasonFor(day('2026-09-15'))).toBe('patrias')
    expect(seasonFor(day('2026-09-16'))).toBeNull()
    expect(seasonFor(day('2026-12-10'))).toBe('navidad')
    expect(seasonFor(day('2026-12-30'))).toBe('anio_nuevo')
    expect(seasonFor(day('2027-01-06'))).toBe('anio_nuevo')
    expect(seasonFor(day('2027-02-14'))).toBe('san_valentin')
    expect(seasonFor(day('2026-08-15'))).toBe('dia_madre')
    expect(seasonFor(day('2026-10-31'))).toBe('halloween')
    expect(seasonFor(day('2026-06-10'))).toBeNull()
  })

  it('las fechas que cambian cada año se calculan: Día del Padre y Black Friday', () => {
    // 2027: tercer domingo de junio = 20; se ve del 14 al 20.
    expect(nthWeekday(2027, 6, 0, 3)).toBe(20)
    expect(seasonFor(day('2027-06-13'))).toBeNull()
    expect(seasonFor(day('2027-06-14'))).toBe('dia_padre')
    expect(seasonFor(day('2027-06-20'))).toBe('dia_padre')
    // 2026: Acción de Gracias el 26 de noviembre; del lunes 23 al Cyber Monday 30.
    expect(seasonFor(day('2026-11-22'))).toBeNull()
    expect(seasonFor(day('2026-11-27'))).toBe('black_friday')
    expect(seasonFor(day('2026-11-30'))).toBe('black_friday')
    // 2024: el Cyber Monday cae el 2 de diciembre, pero desde el 1 manda la Navidad.
    expect(seasonFor(day('2024-11-29'))).toBe('black_friday')
    expect(seasonFor(day('2024-12-02'))).toBe('navidad')
  })

  it('Anexión del Partido de Nicoya: del 18 al 25 de julio', () => {
    expect(seasonFor(day('2027-07-25'))).toBe('guanacaste')
    expect(seasonFor(day('2027-07-26'))).toBeNull()
  })

  it('usa la hora de Costa Rica: el 16 de septiembre a las 0:30 en UTC todavía es 15 allá', () => {
    expect(seasonFor(new Date('2026-09-16T00:30:00Z'))).toBe('patrias')
  })

  it('resolveDecor: apagada, según el calendario o una festividad fija', () => {
    expect(resolveDecor('off', day('2026-12-10'))).toBeNull()
    expect(resolveDecor('auto', day('2026-12-10'))).toBe('navidad')
    expect(resolveDecor('patrias', day('2026-06-01'))).toBe('patrias')
    expect(resolveDecor('carnaval', day('2026-12-10'))).toBeNull()
    expect(resolveDecor(undefined)).toBeNull()
    expect(toDecorMode('navidad')).toBe('navidad')
    expect(toDecorMode('x')).toBe('off')
  })
})
