import { describe, expect, it } from 'vitest'
import { barHeights, count, dayPart, longToday, share, shortDay, trendPercent } from './adminMetrics'

describe('métricas del panel', () => {
  it('compara con el periodo anterior y no inventa una tendencia sin datos', () => {
    expect(trendPercent(150, 100)).toBe(50)
    expect(trendPercent(50, 100)).toBe(-50)
    expect(trendPercent(10, 0)).toBeNull()
  })
  it('calcula porcentajes sin dividir entre cero', () => {
    expect(share(1, 3)).toBe(33)
    expect(share(5, 0)).toBe(0)
  })
  it('da formato a días y cifras', () => {
    expect(shortDay('2026-12-09')).toMatch(/^9 dic/)
    expect(shortDay('malo')).toBe('malo')
    expect(count(12345)).toBe((12345).toLocaleString('es-CR'))
  })
  it('escala las barras a la mayor y deja visibles las pequeñas', () => {
    expect(barHeights([0, 1, 50, 100])).toEqual([0, 4, 50, 100])
    expect(barHeights([0, 0])).toEqual([0, 0])
  })
})

describe('finanzas', () => {
  it('nombra el mes y da formato al dinero', async () => {
    const { monthLabel, formatMoney } = await import('./adminMetrics')
    expect(monthLabel('2026-11')).toMatch(/nov.*2026/)
    expect(monthLabel('raro')).toBe('raro')
    expect(formatMoney('30000.00')).toMatch(/30\s?000/)
    expect(formatMoney('12.5', 'USD')).toMatch(/12,50/)
  })
})

describe('saludo del resumen', () => {
  it('usa la hora de Costa Rica (UTC-6)', () => {
    expect(dayPart(new Date('2026-12-10T14:00:00Z'))).toBe('morning') // 8:00
    expect(dayPart(new Date('2026-12-10T20:00:00Z'))).toBe('afternoon') // 14:00
    expect(dayPart(new Date('2026-12-11T03:00:00Z'))).toBe('evening') // 21:00
    expect(dayPart(new Date('2026-12-10T08:00:00Z'))).toBe('evening') // 2:00
  })
  it('da la fecha larga en español', () => {
    expect(longToday(new Date('2026-12-10T18:00:00Z'))).toMatch(/jueves.*10 de diciembre/)
  })
})
