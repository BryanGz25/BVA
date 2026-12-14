import { describe, expect, it } from 'vitest'
import { metricValue, splitMetrics } from './agentResults'

describe('cifras del resultado de un agente', () => {
  it('muestra colones sin decimales y conteos simples', () => {
    expect(metricValue({ key: 'recovered', value: 84000, currency: 'CRC' }).replace(/\s/g, ' ')).toBe('₡84 000')
    expect(metricValue({ key: 'paid', value: 3 })).toBe('3')
    expect(metricValue({ key: 'weekChange', value: 12 })).toBe('+12%')
    expect(metricValue({ key: 'weekChange', value: -5 })).toBe('-5%')
    expect(metricValue({ key: 'occupancy30', value: 40 })).toBe('40%')
  })

  it('separa la cifra principal (todas sus monedas) de las demás', () => {
    const { main, rest } = splitMetrics([
      { key: 'recovered', value: 1, currency: 'CRC' },
      { key: 'recovered', value: 2, currency: 'USD' },
      { key: 'paid', value: 1 },
    ])
    expect(main.map((m) => m.currency)).toEqual(['CRC', 'USD'])
    expect(rest.map((m) => m.key)).toEqual(['paid'])
    expect(splitMetrics([])).toEqual({ main: [], rest: [] })
  })
})
