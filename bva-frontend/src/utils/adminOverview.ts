/** Cifras del resumen del super administrador: ingreso recurrente de planes más el de agentes. */
type Currency = { currency: string; monthlyRecurring: string | number; collectedThisMonth: string | number }

export type RecurringTotals = { plans: number; agents: number; total: number; collected: number }

/** Solo colones: los agentes se cobran en CRC; otra moneda de planes se muestra aparte en «Ingresos». */
export function recurringTotals(currencies: readonly Currency[], agentsMonthly = 0): RecurringTotals {
  const crc = currencies.find((c) => c.currency === 'CRC')
  const plans = Number(crc?.monthlyRecurring ?? 0)
  const agents = Number(agentsMonthly)
  return { plans, agents, total: Math.round((plans + agents) * 100) / 100, collected: Number(crc?.collectedThisMonth ?? 0) }
}
