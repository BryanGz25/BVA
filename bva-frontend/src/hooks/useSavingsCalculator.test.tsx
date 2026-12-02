import { act, renderHook } from '@testing-library/react'
import { expect, it } from 'vitest'
import { useSavingsCalculator } from './useSavingsCalculator'
import { SAVINGS_LIMITS } from '../utils/savings'

it.each([
  ['999', '-5', String(SAVINGS_LIMITS.hours), '0'],
  ['', '2000000', '0', String(SAVINGS_LIMITS.rate)],
  ['2.5', '3000', '2.5', '3000'],
])('ajusta los campos al salir: %s y %s', (hours, rate, expectedHours, expectedRate) => {
  const { result } = renderHook(useSavingsCalculator)
  act(() => { result.current.setHours(hours); result.current.setRate(rate) })
  expect(result.current.hours).toBe(hours)
  act(() => { result.current.blurHours(); result.current.blurRate() })
  expect(result.current.hours).toBe(expectedHours)
  expect(result.current.rate).toBe(expectedRate)
})
