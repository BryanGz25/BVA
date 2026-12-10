/** Geometría de los gráficos del panel (funciones puras, sin React). */

/** Tope «redondo» del eje: 87 → 100, 1 340 → 1 500, 0 → 1. Así las líneas guía caen en cifras legibles. */
export function niceMax(value: number): number {
  if (!(value > 0)) return 1
  const power = 10 ** Math.floor(Math.log10(value))
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((s) => s * power >= value) ?? 10
  return step * power
}

/** Líneas guía del eje: 0, ¼, ½, ¾ y el tope. */
export const ticks = (max: number): number[] => [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f * 100) / 100)

/** Posición vertical (0 arriba, 100 abajo) de un valor en un eje de 0 a max. */
export const yPercent = (value: number, max: number) => 100 - Math.min(100, Math.max(0, (value / max) * 100))

/** Posición horizontal de cada punto (0 a 100): el primero en el borde izquierdo y el último en el derecho. */
export const xPercent = (index: number, total: number) => (total <= 1 ? 50 : (index / (total - 1)) * 100)

/** Trazo SVG de la línea en una caja de 100 × 100 (la caja se estira al ancho real). */
export function linePath(values: readonly number[], max: number): string {
  return values.map((v, i) => `${i === 0 ? 'M' : 'L'}${xPercent(i, values.length).toFixed(2)},${yPercent(v, max).toFixed(2)}`).join(' ')
}

/** Área bajo la línea (para una sola serie). */
export function areaPath(values: readonly number[], max: number): string {
  if (values.length === 0) return ''
  return `${linePath(values, max)} L${xPercent(values.length - 1, values.length).toFixed(2)},100 L${xPercent(0, values.length).toFixed(2)},100 Z`
}

/** Partes de un total en porcentaje (enteros que suman 100 si hay algo; las vacías quedan en 0). */
export function shares(values: readonly number[]): number[] {
  const total = values.reduce((sum, v) => sum + Math.max(0, v), 0)
  if (total === 0) return values.map(() => 0)
  const raw = values.map((v) => (Math.max(0, v) / total) * 100)
  const floors = raw.map(Math.floor)
  let left = 100 - floors.reduce((sum, v) => sum + v, 0)
  // Reparte lo que falta a las partes con mayor resto (así la suma da exactamente 100).
  for (const i of raw.map((v, i) => [v - Math.floor(v), i] as const).sort((a, b) => b[0] - a[0]).map(([, i]) => i)) {
    if (left <= 0) break
    if (raw[i]! > 0) {
      floors[i]! += 1
      left -= 1
    }
  }
  return floors
}

/** Circunferencia del anillo de la dona (radio 40 en una caja de 100 × 100). */
export const DONUT_CIRCUMFERENCE = 2 * Math.PI * 40
/** Espacio entre partes de la dona, en unidades del anillo (≈ 2 px a tamaño normal). */
const DONUT_GAP = 1.6

/**
 * Trazo de cada parte de la dona (`stroke-dasharray` y `stroke-dashoffset`), empezando arriba.
 * Las partes vacías quedan en null. Con una sola parte el anillo va completo, sin hueco.
 */
export function donutArcs(values: readonly number[]): ({ dash: string; offset: number } | null)[] {
  const total = values.reduce((sum, v) => sum + Math.max(0, v), 0)
  if (total === 0) return values.map(() => null)
  const filled = values.filter((v) => v > 0).length
  const gap = filled > 1 ? DONUT_GAP : 0
  let start = 0
  return values.map((v) => {
    if (!(v > 0)) return null
    const length = (v / total) * DONUT_CIRCUMFERENCE
    const arc = { dash: `${Math.max(0.01, length - gap).toFixed(2)} ${DONUT_CIRCUMFERENCE.toFixed(2)}`, offset: Number((-start).toFixed(2)) }
    start += length
    return arc
  })
}
