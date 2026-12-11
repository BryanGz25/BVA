import { describe, expect, it } from 'vitest'
import { ENTRY, SANTA, SANTA_GIFTS, SPAN, passTime } from './santaFlight'

describe('santaFlight', () => {
  it('el cruce ocupa el 20 % del ciclo, como dicen los keyframes de styles.css', () => {
    expect(SANTA.FLIGHT / SANTA.CYCLE).toBe(0.2)
  })

  it('cada regalo cae después del anterior, mientras el trineo está en pantalla', () => {
    const delays = SANTA_GIFTS.map((g) => g.delay)
    expect(delays).toEqual([...delays].sort((a, b) => a - b))
    expect(delays[0]).toBeGreaterThan(SANTA.START)
    expect(delays.at(-1)).toBeLessThan(SANTA.START + SANTA.FLIGHT)
    expect(passTime(50)).toBeCloseTo(SANTA.START + SANTA.FLIGHT * ((50 + ENTRY) / SPAN))
  })

  it('en el celular cae la mitad', () => {
    expect(SANTA_GIFTS.filter((g) => g.mobile)).toHaveLength(3)
  })
})
