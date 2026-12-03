import { describe, expect, it } from 'vitest'
import { tenantBillingView } from './tenantBilling'

const subscription = { plan: 'growth', billingCycle: 'monthly', price: '1', currency: 'CRC', currentPeriodEnd: '2026-12-01', due: null } as const

describe('tenantBillingView', () => {
  it('distingue sin suscripción, al día, por confirmar y vencida', () => {
    expect(tenantBillingView({}).state).toBe('Sin suscripción')
    expect(tenantBillingView({ subscription }).state).toBe('Al día')
    expect(tenantBillingView({ subscription, pendingPayments: 1 }).state).toBe('Por confirmar')
    expect(tenantBillingView({ subscription: { ...subscription, due: 'expired' }, pendingPayments: 1 }).state).toBe('Vencida')
  })
})
