import { useState } from 'react'
import { SAVINGS_DEFAULTS, SAVINGS_LIMITS, estimateSavings, toAmount } from '../utils/savings'

/** Estado de la calculadora de horas recuperadas. Nada se guarda ni se envía. */
export function useSavingsCalculator() {
  const [hours, setHours] = useState(String(SAVINGS_DEFAULTS.hours))
  const [rate, setRate] = useState(String(SAVINGS_DEFAULTS.rate))
  const [share, setShare] = useState<number>(SAVINGS_DEFAULTS.share)
  const result = estimateSavings(
    toAmount(hours, SAVINGS_LIMITS.hours),
    toAmount(rate, SAVINGS_LIMITS.rate),
    share,
  )
  const blurHours = () => setHours(String(toAmount(hours, SAVINGS_LIMITS.hours)))
  const blurRate = () => setRate(String(toAmount(rate, SAVINGS_LIMITS.rate)))
  return { blurHours, blurRate, hours, setHours, rate, setRate, share, setShare, result }
}
