import { expect, it } from 'vitest'
import { useSavingsCalculator } from './useSavingsCalculator'
import { SAVINGS_LIMITS } from '../utils/savings'
import { renderHook } from '../test/hook'

it.each([
  ['999', '-5', String(SAVINGS_LIMITS.hours), '0'],
  ['', '2000000', '0', String(SAVINGS_LIMITS.rate)],
  ['2.5', '3000', '2.5', '3000'],
])('ajusta los campos al salir: %s y %s', (hours, rate, expectedHours, expectedRate) => {
  const result = renderHook(useSavingsCalculator)
  result.hours.set(hours)
  result.rate.set(rate)
  expect(result.hours()).toBe(hours)
  result.blurHours()
  result.blurRate()
  expect(result.hours()).toBe(expectedHours)
  expect(result.rate()).toBe(expectedRate)
})
