import { describe, expect, it } from 'vitest'
import { DEMO_TENANTS, type DemoTenant } from '../config/adminDemo'
import { TRIAL_DAYS } from '../config/pricing'
import {
  addDays,
  buildPayments,
  createTenant,
  monthlyRecurring,
  planLabel,
  subscriptionState,
  tenantQuote,
  validateNewCompany,
} from './adminBilling'
import { blankQuote, modularQuote } from './pricing'

const TODAY = '2026-11-27'
const base: DemoTenant = { ...DEMO_TENANTS[0], status: 'Activa', nextCharge: addDays(TODAY, 30) }

describe('panel: mensualidad y estado de cada empresa', () => {
  it('usa los mismos precios que el sitio público', () => {
    expect(tenantQuote(base)).toEqual(modularQuote(base.modules, base.billing))
    const blanca = { ...base, kind: 'blanca' as const, plan: 'premium', modules: [] }
    expect(tenantQuote(blanca)).toEqual(blankQuote('premium', base.billing))
    expect(planLabel(blanca)).toBe('Página blanca Premium')
    expect(planLabel(base)).toMatch(/^Página modular · \d módulos$/)
  })

  it('distingue al día, por vencer, vencida, en prueba y suspendida', () => {
    expect(subscriptionState({ status: 'Activa', nextCharge: addDays(TODAY, 8) }, TODAY)).toBe(
      'Al día',
    )
    expect(subscriptionState({ status: 'Activa', nextCharge: addDays(TODAY, 7) }, TODAY)).toBe(
      'Por vencer',
    )
    expect(subscriptionState({ status: 'Activa', nextCharge: addDays(TODAY, -1) }, TODAY)).toBe(
      'Vencida',
    )
    expect(subscriptionState({ status: 'En prueba', nextCharge: TODAY }, TODAY)).toBe('En prueba')
    expect(subscriptionState({ status: 'Suspendida', nextCharge: TODAY }, TODAY)).toBe('Suspendida')
  })

  it('el ingreso mensual solo cuenta empresas activas', () => {
    const activas = DEMO_TENANTS.filter((t) => t.status === 'Activa')
    const esperado = activas.reduce((s, t) => s + tenantQuote(t).perMonth, 0)
    expect(monthlyRecurring(DEMO_TENANTS)).toBe(esperado)
    expect(monthlyRecurring([{ ...base, status: 'Suspendida' }])).toBe(0)
  })
})

describe('panel: pagos de ejemplo', () => {
  const payments = buildPayments(DEMO_TENANTS, '2099-01-01')
  const today = new Date().toISOString().slice(0, 10)
  const real = buildPayments(DEMO_TENANTS, today)

  it('ninguna empresa en prueba tiene pagos y ninguna fecha está en el futuro', () => {
    const trial = DEMO_TENANTS.filter((t) => t.status === 'En prueba').map((t) => t.id)
    expect(real.some((p) => trial.includes(p.tenantId))).toBe(false)
    expect(real.every((p) => p.date <= today)).toBe(true)
    expect(payments.length).toBeGreaterThan(real.length - 1)
  })

  it('la suspendida tiene un cobro rechazado y la vencida uno pendiente', () => {
    const suspendida = DEMO_TENANTS.find((t) => t.status === 'Suspendida')!
    expect(real.some((p) => p.tenantId === suspendida.id && p.status === 'Rechazado')).toBe(true)
    const vencida = DEMO_TENANTS.find((t) => subscriptionState(t, today) === 'Vencida')!
    expect(real.some((p) => p.tenantId === vencida.id && p.status === 'Pendiente')).toBe(true)
  })

  it('el monto de cada pago es la mensualidad o el cobro anual de la empresa', () => {
    for (const p of real) {
      const t = DEMO_TENANTS.find((x) => x.id === p.tenantId)!
      const q = tenantQuote(t)
      expect(p.amount).toBe(q.yearlyCharge ?? q.monthly)
    }
  })
})

describe('panel: agregar empresa', () => {
  const input = {
    name: 'Ferretería El Tornillo',
    email: 'ventas@eltornillo.cr',
    business: 'tienda',
    kind: 'modular' as const,
    plan: '',
    modules: ['commerce' as const],
    billing: 'mensual' as const,
  }

  it('valida nombre, correo, módulos y nombres repetidos', () => {
    expect(validateNewCompany(input, DEMO_TENANTS)).toEqual({})
    const errores = validateNewCompany(
      { ...input, name: ' ', email: 'x', modules: [] },
      DEMO_TENANTS,
    )
    expect(Object.keys(errores).sort()).toEqual(['email', 'modules', 'name'])
    expect(validateNewCompany({ ...input, name: 'hotel selva verde' }, DEMO_TENANTS).name).toMatch(
      /Ya existe/,
    )
  })

  it('la empresa nueva empieza en prueba', () => {
    const t = createTenant(input, 99, TODAY, 'cafeteria')
    expect(t).toMatchObject({
      id: 99,
      status: 'En prueba',
      slug: 'ferreteria-el-tornillo',
      since: TODAY,
    })
    expect(t.nextCharge).toBe(addDays(TODAY, TRIAL_DAYS))
  })
})
