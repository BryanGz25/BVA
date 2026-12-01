import { describe, expect, it } from 'vitest'
import { brandingProblem } from './branding'
import { toPayment, toSubscription, emptyPayment, EMPTY_SUBSCRIPTION } from './billingForm'

describe('marca de la empresa', () => {
  it('exige color #RRGGBB y logo https', () => {
    expect(brandingProblem('#112233', '')).toBeNull()
    expect(brandingProblem('#112233', 'https://ejemplo.cr/logo.png')).toBeNull()
    expect(brandingProblem('azul', '')).toMatch(/color/i)
    expect(brandingProblem('#112233', 'http://ejemplo.cr/logo.png')).toMatch(/https/)
    expect(brandingProblem('#112233', 'javascript:alert(1)')).not.toBeNull()
  })
})

describe('suscripciones y pagos', () => {
  it('valida antes de enviar', () => {
    expect(toSubscription(EMPTY_SUBSCRIPTION)).toBe('Elija una empresa.')
    const form = { ...EMPTY_SUBSCRIPTION, tenantId: '3', price: '30000', start: '2026-12-01', end: '2027-01-01' }
    expect(toSubscription(form)).toMatchObject({ tenantId: '3', price: 30000 })
    expect(typeof toSubscription({ ...form, end: '2026-11-01' })).toBe('string')
  })

  it('un pago pendiente nunca renueva el periodo', () => {
    const form = { ...emptyPayment('30000.00', '2026-12-01'), renew: true }
    expect(toPayment(form)).toMatchObject({ amount: 30000, renew: true })
    expect(toPayment({ ...form, status: 'pending' })).toMatchObject({ renew: false })
    expect(typeof toPayment({ ...form, amount: '0' })).toBe('string')
  })
})
