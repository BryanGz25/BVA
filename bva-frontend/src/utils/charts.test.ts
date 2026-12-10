import { describe, expect, it } from 'vitest'
import { DONUT_CIRCUMFERENCE, donutArcs, areaPath, linePath, niceMax, shares, ticks, xPercent, yPercent } from './charts'

describe('charts', () => {
  it('niceMax redondea hacia arriba a una cifra legible', () => {
    expect(niceMax(0)).toBe(1)
    expect(niceMax(87)).toBe(100)
    expect(niceMax(1340)).toBe(1500)
    expect(niceMax(5)).toBe(5)
    expect(ticks(100)).toEqual([0, 25, 50, 75, 100])
  })

  it('posiciones: el eje y va de abajo hacia arriba y el x de borde a borde', () => {
    expect(yPercent(0, 100)).toBe(100)
    expect(yPercent(100, 100)).toBe(0)
    expect(yPercent(500, 100)).toBe(0)
    expect(xPercent(0, 5)).toBe(0)
    expect(xPercent(4, 5)).toBe(100)
    expect(xPercent(0, 1)).toBe(50)
  })

  it('trazos SVG de línea y área', () => {
    expect(linePath([0, 10], 10)).toBe('M0.00,100.00 L100.00,0.00')
    expect(areaPath([0, 10], 10)).toBe('M0.00,100.00 L100.00,0.00 L100.00,100 L0.00,100 Z')
    expect(areaPath([], 10)).toBe('')
  })

  it('shares: enteros que suman 100 y vacíos en 0', () => {
    expect(shares([1, 1, 1])).toEqual([34, 33, 33])
    expect(shares([0, 0])).toEqual([0, 0])
    expect(shares([3, 0, 1])).toEqual([75, 0, 25])
    expect(shares([2, 1, 1, 1, 1, 1]).reduce((a, b) => a + b, 0)).toBe(100)
  })
})

describe('donutArcs', () => {
  it('reparte el anillo con huecos y salta las partes vacías', () => {
    const arcs = donutArcs([1, 0, 1])
    expect(arcs[1]).toBeNull()
    const half = DONUT_CIRCUMFERENCE / 2
    expect(arcs[0]!.offset).toBe(0)
    expect(arcs[2]!.offset).toBeCloseTo(-half, 1)
    expect(Number(arcs[0]!.dash.split(' ')[0])).toBeCloseTo(half - 1.6, 1)
  })
  it('una sola parte va completa y sin datos no hay trazos', () => {
    expect(Number(donutArcs([5])[0]!.dash.split(' ')[0])).toBeCloseTo(DONUT_CIRCUMFERENCE, 1)
    expect(donutArcs([0, 0])).toEqual([null, null])
  })
})
