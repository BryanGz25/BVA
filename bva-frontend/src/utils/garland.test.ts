import { describe, expect, it } from 'vitest'
import { garlandSegment, stagger } from './garland'
import { SEASON_STYLES } from '../config/seasonalDecor'

describe('garlandSegment', () => {
  it('cada tramo trae sus adornos y se repite hasta cubrir 3000 px', () => {
    const lights = garlandSegment(SEASON_STYLES.navidad)
    expect(lights.ornaments).toHaveLength(4)
    expect(lights.copies.at(-1)! + lights.period).toBeGreaterThanOrEqual(3000)
    expect(lights.ornaments.map((o) => o.k)).toEqual([0, 1, 2, 3])
  })

  it('los banderines se inclinan con el cordón y las luces no', () => {
    const flags = garlandSegment(SEASON_STYLES.patrias).ornaments
    expect(flags[0]!.transform).not.toContain('rotate(0.00)')
    expect(garlandSegment(SEASON_STYLES.navidad).ornaments[0]!.transform).toContain('rotate(0.00)')
  })

  it('los retrasos son negativos y escalonados', () => {
    expect(stagger(0, 4)).toBe('-0.00s')
    expect(stagger(1, 4)).toBe('-0.73s')
  })
})
