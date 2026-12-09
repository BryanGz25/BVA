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
