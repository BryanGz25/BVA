import { computed, signal } from '@angular/core'
import { SAVINGS_DEFAULTS, SAVINGS_LIMITS, estimateSavings, toAmount } from '../utils/savings'

/** Estado de la calculadora de horas recuperadas. Nada se guarda ni se envía. */
export function useSavingsCalculator() {
  const hours = signal(String(SAVINGS_DEFAULTS.hours))
  const rate = signal(String(SAVINGS_DEFAULTS.rate))
  const share = signal<number>(SAVINGS_DEFAULTS.share)
  const result = computed(() => estimateSavings(toAmount(hours(), SAVINGS_LIMITS.hours), toAmount(rate(), SAVINGS_LIMITS.rate), share()))
  const blurHours = () => hours.set(String(toAmount(hours(), SAVINGS_LIMITS.hours)))
  const blurRate = () => rate.set(String(toAmount(rate(), SAVINGS_LIMITS.rate)))
  return { blurHours, blurRate, hours, rate, share, result }
}
