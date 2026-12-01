import { describe, expect, it } from 'vitest'
import { estimateSavings, toAmount } from './savings'
import { startingPrice } from './pricing'
import { BLANK_PLAN_PRICES, MODULAR_BASE_PRICE } from '../config/pricing'

describe('calculadora de ahorro', () => {
  it('estima horas y dinero al mes', () => {
    expect(estimateSavings(12, 3000, 0.5)).toEqual({ hours: 26, money: 78_000 })
    expect(estimateSavings(0, 3000, 0.7)).toEqual({ hours: 0, money: 0 })
  })

  it('limpia lo que escribe la persona', () => {
    expect(toAmount('', 168)).toBe(0)
    expect(toAmount('-4', 168)).toBe(0)
    expect(toAmount('abc', 168)).toBe(0)
    expect(toAmount('7,5', 168)).toBe(7.5)
    expect(toAmount('900', 168)).toBe(168)
  })

  it('el precio «desde» sale de la configuración', () => {
    expect(startingPrice('blanca')).toBe(BLANK_PLAN_PRICES.basica)
    expect(startingPrice('modular')).toBe(MODULAR_BASE_PRICE)
  })
})
