import { describe, expect, it } from 'vitest'
import { planProposal, toBilling } from './clientPlan'
import { MODULAR_BASE_PRICE, MODULE_PRICES, MONTHLY_CAP } from '../config/pricing'

const ALL = ['crm', 'appointments', 'tourism', 'commerce', 'campaigns', 'ai_agents']

describe('propuesta del plan del cliente', () => {
  it('con todos los módulos paga el tope mensual y no hay nada que sugerir', () => {
    const p = planProposal(ALL, 'mensual')
    expect(p.quote.monthly).toBe(MONTHLY_CAP)
    expect(p.quote.capSavings).toBeGreaterThan(0)
    expect(p.suggestions).toEqual([])
    expect(p.lines).toHaveLength(6)
  })

  it('pagar anual ahorra dos meses', () => {
    const p = planProposal(ALL, 'mensual')
    expect(p.annualSavings).toBe(MONTHLY_CAP * 2)
    expect(planProposal(ALL, 'anual').annualSavings).toBe(0)
  })

  it('cada módulo sugerido suma su precio con el descuento por paquete ya aplicado', () => {
    const p = planProposal(['crm', 'appointments'], 'mensual')
    expect(p.quote.monthly).toBe(MODULAR_BASE_PRICE + MODULE_PRICES.crm + MODULE_PRICES.appointments)
    // Con 3 módulos entra el 10 %: campañas cuesta menos que su precio de lista.
    const campaigns = p.suggestions.find((s) => s.id === 'campaigns')!
    expect(campaigns.extraPerMonth).toBeLessThan(MODULE_PRICES.campaigns)
    expect(p.suggestions[0].extraPerMonth).toBeLessThanOrEqual(p.suggestions.at(-1)!.extraPerMonth)
  })

  it('traduce la forma de pago del backend', () => {
    expect(toBilling('yearly')).toBe('anual')
    expect(toBilling('monthly')).toBe('mensual')
    expect(toBilling(null)).toBe('mensual')
  })
})
