/** Validación y armado de los formularios de suscripciones y pagos. */
import { adminLive } from '../content/es'
import type { NewPayment, NewSubscription } from '../services/adminBillingService'

const { errors } = adminLive.billing

export type SubscriptionForm = { tenantId: string; plan: string; billingCycle: string; status: string; price: string; start: string; end: string }
export type PaymentForm = { amount: string; method: string; status: string; paidOn: string; reference: string; renew: boolean }

export const EMPTY_SUBSCRIPTION: SubscriptionForm = { tenantId: '', plan: 'starter', billingCycle: 'monthly', status: 'active', price: '', start: '', end: '' }

export const emptyPayment = (amount: string, today: string): PaymentForm => ({
  amount: String(Number(amount)), method: 'sinpe', status: 'paid', paidOn: today, reference: '', renew: false,
})

/** Devuelve el cuerpo para la API o el mensaje del primer problema. */
export function toSubscription(form: SubscriptionForm): NewSubscription | string {
  if (!form.tenantId) return errors.tenant
  const price = Number(form.price)
  if (!form.price.trim() || !Number.isFinite(price) || price < 0) return errors.price
  if (!form.start || !form.end || form.end <= form.start) return errors.period
  return {
    tenantId: form.tenantId,
    plan: form.plan as NewSubscription['plan'],
    billingCycle: form.billingCycle as NewSubscription['billingCycle'],
    status: form.status as NewSubscription['status'],
    price,
    currentPeriodStart: form.start,
    currentPeriodEnd: form.end,
  }
}

export function toPayment(form: PaymentForm): NewPayment | string {
  const amount = Number(form.amount)
  if (!Number.isFinite(amount) || amount <= 0) return errors.amount
  if (!form.paidOn) return errors.date
  return {
    amount,
    method: form.method as NewPayment['method'],
    status: form.status as NewPayment['status'],
    paidOn: form.paidOn,
    ...(form.reference.trim() ? { reference: form.reference.trim() } : {}),
    // Solo un pago recibido adelanta el periodo.
    renew: form.status === 'paid' && form.renew,
  }
}

export const formatAmount = (value: string, currency: string) =>
  new Intl.NumberFormat('es-CR', { style: 'currency', currency, maximumFractionDigits: 2 }).format(Number(value))

/** "2026-12" → "diciembre de 2026". */
export const monthLabel = (month: string) =>
  new Intl.DateTimeFormat('es-CR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-15T12:00:00Z`))
