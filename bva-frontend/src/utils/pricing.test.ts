import { describe, expect, it } from 'vitest'
import {
  BLANK_PLAN_PRICES,
  MODULAR_BASE_PRICE,
  MODULE_PRICES,
  MONTHLY_CAP,
  withIva,
} from '../config/pricing'
import { modularPlan } from '../content/es'
import {
  applyBilling,
  bestAddOn,
  benefitsFor,
  blankQuote,
  bundleRate,
  formatColones,
  modularQuote,
} from './pricing'

describe('precios: forma de pago', () => {
  it('en anual se cobran 10 meses y se reciben 12', () => {
    const anual = applyBilling(12_000, 'anual')
    expect(anual.yearlyCharge).toBe(120_000)
    expect(anual.perMonth).toBe(10_000)
    expect(applyBilling(12_000, 'mensual')).toEqual({
      perMonth: 12_000,
      yearlyCharge: null,
      perYear: 144_000,
    })
  })

  it('los planes de página blanca cuestan menos de ₡95 000 al mes y el anual ahorra 2 meses', () => {
    for (const price of Object.values(BLANK_PLAN_PRICES)) expect(price).toBeLessThan(95_000)
    expect(blankQuote('negocio', 'anual').yearlySavings).toBe(BLANK_PLAN_PRICES.negocio * 2)
    expect(blankQuote('no-existe', 'mensual').monthly).toBe(BLANK_PLAN_PRICES.negocio)
  })

  it('da formato de colones con espacio de miles', () => {
    expect(formatColones(34900)).toBe('₡34 900')
    expect(formatColones(1234567)).toBe('₡1 234 567')
  })
})

describe('precios: página modular', () => {
  it('cada módulo del catálogo tiene precio', () => {
    for (const m of modularPlan.modules) expect(MODULE_PRICES[m.id]).toBeGreaterThan(0)
  })

  it('aplica 10 % desde 3 módulos y 15 % desde 5', () => {
    expect(bundleRate(2)).toBe(0)
    expect(bundleRate(3)).toBe(0.1)
    expect(bundleRate(5)).toBe(0.15)
    const quote = modularQuote(['crm', 'appointments', 'campaigns'], 'mensual')
    const list = MODULE_PRICES.crm + MODULE_PRICES.appointments + MODULE_PRICES.campaigns
    expect(quote.discount).toBe(Math.round((list * 0.1) / 100) * 100)
    expect(quote.monthly).toBe(MODULAR_BASE_PRICE + list - quote.discount)
  })

  it('nunca pasa del tope mensual, aunque active todo', () => {
    const all = modularPlan.modules.map((m) => m.id)
    const quote = modularQuote(all, 'mensual')
    expect(quote.monthly).toBe(MONTHLY_CAP)
    expect(quote.capSavings).toBeGreaterThan(0)
  })

  it('cada rubro con sus módulos sugeridos queda por debajo de ₡155 000 al mes y del tope', () => {
    for (const business of modularPlan.businesses) {
      expect(modularQuote(business.suggested, 'mensual').monthly).toBeLessThan(
        Math.min(155_000, MONTHLY_CAP),
      )
    }
  })
})

describe('precios: beneficios', () => {
  it('los del anual aparecen bloqueados en mensual y se desbloquean en anual', () => {
    const mensual = benefitsFor('modular', 'mensual')
    const anual = benefitsFor('modular', 'anual')
    expect(mensual.find((b) => b.id === 'dominio')?.unlocked).toBe(false)
    expect(anual.find((b) => b.id === 'dominio')?.unlocked).toBe(true)
    expect(anual.some((b) => b.id === 'permanencia')).toBe(false)
    expect(mensual.find((b) => b.id === 'tope')?.label).toContain(formatColones(MONTHLY_CAP))
  })

  it('la migración y el tope son solo de la página modular', () => {
    const blanca = benefitsFor('blanca', 'anual').map((b) => b.id)
    expect(blanca).not.toContain('migracion')
    expect(blanca).not.toContain('tope')
  })
})

describe('módulo que conviene sumar', () => {
  const ALL = Object.keys(MODULE_PRICES)

  it('sin descuento ni tope a la vista no sugiere nada', () => {
    expect(bestAddOn([], ALL, 'mensual')).toBeNull()
  })

  it('con dos módulos sugiere el tercero más barato, que activa el paquete', () => {
    // Con campañas entra el 10 % sobre los tres módulos; suma su precio menos ese descuento.
    const { crm, appointments, campaigns } = MODULE_PRICES
    const discount = Math.round(((crm + appointments + campaigns) * 0.1) / 100) * 100
    expect(bestAddOn(['crm', 'appointments'], ALL, 'mensual')).toEqual({
      id: 'campaigns',
      extraPerMonth: campaigns - discount,
      savedPerMonth: discount,
    })
  })

  it('en el tope, sumar un módulo no sube la mensualidad', () => {
    const atCap = ['crm', 'appointments', 'tourism', 'commerce', 'ai_agents']
    expect(bestAddOn(atCap, ALL, 'mensual')).toEqual({
      id: 'campaigns',
      extraPerMonth: 0,
      savedPerMonth: MODULE_PRICES.campaigns,
    })
  })

  it('con tres módulos no insiste: el cuarto no cambia el descuento', () => {
    expect(bestAddOn(['crm', 'appointments', 'campaigns'], ALL, 'mensual')).toBeNull()
  })

  it('no sugiere un módulo que ya está activo', () => {
    expect(bestAddOn(['crm', 'appointments'], ['crm'], 'mensual')).toBeNull()
  })
})

describe('precios con IVA', () => {
  it('suma el 13 % y redondea a la centena', () => {
    expect(withIva(7_900)).toBe(8_900)
    expect(withIva(34_900)).toBe(39_400)
    expect(BLANK_PLAN_PRICES.basica).toBe(50_700)
  })
})
