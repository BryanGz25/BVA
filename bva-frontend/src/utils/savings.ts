/** Estimación de tiempo y dinero que se recupera al automatizar. Funciones puras. */

/** Semanas promedio por mes (52 / 12). */
export const WEEKS_PER_MONTH = 52 / 12

export const SAVINGS_DEFAULTS = Object.freeze({ hours: 10, rate: 3000, share: 0.5 })
export const SAVINGS_LIMITS = Object.freeze({ hours: 168, rate: 1_000_000 })

/** Número escrito por la persona: vacío o inválido = 0; nunca negativo ni sobre el máximo. */
export function toAmount(value: string, max: number): number {
  const amount = Number(value.replace(',', '.'))
  return Number.isFinite(amount) ? Math.min(Math.max(amount, 0), max) : 0
}

export function estimateSavings(hoursPerWeek: number, hourlyRate: number, share: number) {
  const hours = Math.round(hoursPerWeek * WEEKS_PER_MONTH * share)
  return { hours, money: Math.round((hours * hourlyRate) / 100) * 100 }
}
