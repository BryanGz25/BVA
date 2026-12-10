/** Cálculos y formatos de las métricas del panel de BVA (funciones puras). */

/** 12 345 → «12 345» con el formato de Costa Rica. */
export const count = (value: number): string => Math.round(value).toLocaleString('es-CR')

/** Cambio porcentual redondeado; null si antes no había datos con qué comparar. */
export function trendPercent(current: number, previous: number): number | null {
  if (previous <= 0) return null
  return Math.round(((current - previous) / previous) * 100)
}

/** Parte de un total, en porcentaje entero (0 si el total es 0). */
export const share = (part: number, total: number): number => (total > 0 ? Math.round((part / total) * 100) : 0)

/** «2026-12-09» → «9 dic». */
export function shortDay(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)
  if (!year || !month || !day) return iso
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('es-CR', { day: 'numeric', month: 'short', timeZone: 'UTC' }).replace('.', '')
}

/** Altura de cada barra respecto a la mayor (en %), con un mínimo visible si hay algo. */
export function barHeights(values: readonly number[]): number[] {
  const max = Math.max(0, ...values)
  return values.map((v) => (max === 0 || v === 0 ? 0 : Math.max(4, Math.round((v / max) * 100))))
}

/** "2026-11" -> "nov 2026". */
export function monthLabel(month: string): string {
  const [year, m] = month.split('-').map(Number)
  if (!year || !m) return month
  return new Date(Date.UTC(year, m - 1, 1)).toLocaleDateString('es-CR', { month: 'short', year: 'numeric', timeZone: 'UTC' }).replace('.', '')
}

/** Monto en su moneda, sin decimales si es exacto (₡30 000, US$12,50). */
export function formatMoney(value: string | number, currency = 'CRC'): string {
  const amount = Number(value) || 0
  return new Intl.NumberFormat('es-CR', { style: 'currency', currency, maximumFractionDigits: Number.isInteger(amount) ? 0 : 2 }).format(amount)
}

export type DayPart = 'morning' | 'afternoon' | 'evening'

/** Parte del día en Costa Rica, para saludar («buenos días» hasta las 12, «buenas tardes» hasta las 19). */
export function dayPart(date: Date = new Date()): DayPart {
  const hour = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Costa_Rica', hour: 'numeric', hourCycle: 'h23' }).format(date))
  if (hour >= 5 && hour < 12) return 'morning'
  if (hour >= 12 && hour < 19) return 'afternoon'
  return 'evening'
}

/** Fecha larga de hoy en Costa Rica: «miércoles, 10 de diciembre». */
export function longToday(date: Date = new Date()): string {
  return date.toLocaleDateString('es-CR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Costa_Rica' })
}
