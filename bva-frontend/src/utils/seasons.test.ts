import { describe, expect, it } from 'vitest'
import { resolveDecor, seasonFor, toDecorMode } from './seasons'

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
    expect(seasonFor(day('2026-06-20'))).toBeNull()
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
