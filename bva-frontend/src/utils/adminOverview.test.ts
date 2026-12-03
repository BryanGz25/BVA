import { describe, expect, it } from 'vitest'
import { recurringTotals } from './adminOverview'

describe('resumen del super administrador', () => {
  it('suma al ingreso recurrente de los planes el de los agentes de IA', () => {
    const t = recurringTotals([{ currency: 'USD', monthlyRecurring: '50.00', collectedThisMonth: '0' }, { currency: 'CRC', monthlyRecurring: '60000.00', collectedThisMonth: '30000.00' }], 16800)
    expect(t).toEqual({ plans: 60000, agents: 16800, total: 76800, collected: 30000 })
  })

  it('sin datos de agentes ni colones da ceros', () => {
    expect(recurringTotals([])).toEqual({ plans: 0, agents: 0, total: 0, collected: 0 })
  })
})
