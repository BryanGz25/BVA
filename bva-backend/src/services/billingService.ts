import type { SubscriptionPayment } from '../models/billing.js'
import type { Subscription } from '../models/Subscription.js'
import { decimal, todayIn } from '../utils/tenantData.js'

/** La referencia de la pasarela de pago no sale de la API. */
export const subscriptionView = (s: Subscription) => ({
  id: s.id,
  plan: s.plan,
  status: s.status,
  billingCycle: s.billingCycle,
  price: decimal(s.price),
  currency: s.currency,
  currentPeriodStart: s.currentPeriodStart,
  currentPeriodEnd: s.currentPeriodEnd,
  cancelledAt: s.cancelledAt ?? null,
})

export const paymentView = (p: SubscriptionPayment) => ({
  id: p.id,
  subscriptionId: p.subscriptionId,
  amount: decimal(p.amount),
  currency: p.currency,
  method: p.method,
  status: p.status,
  paidOn: p.paidOn,
  reference: p.reference ?? null,
})

/** Siguiente fin de periodo: un mes o un año después, sin pasarse del último día del mes. */
export function addCycle(day: string, cycle: 'monthly' | 'yearly'): string {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number)
  const target = new Date(Date.UTC(year, month - 1 + (cycle === 'yearly' ? 12 : 1), 1))
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  target.setUTCDate(Math.min(date, last))
  return target.toISOString().slice(0, 10)
}

/** Los últimos `count` meses (AAAA-MM), del más viejo al actual, en la hora de Costa Rica. */
export function lastMonths(count: number, now = new Date()): string[] {
  const [year = 0, month = 1] = todayIn('America/Costa_Rica', now).split('-').map(Number)
  return Array.from({ length: count }, (_, i) => new Date(Date.UTC(year, month - count + i, 1)).toISOString().slice(0, 7))
}

const cents = (value: string | number) => Math.round(Number(value) * 100)
const money = (value: number) => (value / 100).toFixed(2)

/**
 * Ingresos por moneda: recurrente mensual (suscripciones activas; las anuales entre 12), lo
 * cobrado por mes y lo pendiente de cobro. Se suma en céntimos para no perder precisión.
 */
export function revenueReport(subscriptions: Subscription[], payments: SubscriptionPayment[], now = new Date()) {
  const months = lastMonths(6, now)
  const currencies = [...new Set(['CRC', ...subscriptions.map((s) => s.currency), ...payments.map((p) => p.currency)])]
  return currencies.map((currency) => {
    const active = subscriptions.filter((s) => s.currency === currency && s.status === 'active')
    const own = payments.filter((p) => p.currency === currency)
    const total = (list: SubscriptionPayment[]) => list.reduce((sum, p) => sum + cents(p.amount), 0)
    const paid = own.filter((p) => p.status === 'paid')
    const byMonth = months.map((month) => ({ month, total: money(total(paid.filter((p) => p.paidOn.startsWith(month)))) }))
    const mrr = active.reduce((sum, s) => sum + Math.round(cents(s.price) / (s.billingCycle === 'yearly' ? 12 : 1)), 0)
    return {
      currency,
      activeSubscriptions: active.length,
      monthlyRecurring: money(mrr),
      collectedThisMonth: byMonth.at(-1)!.total,
      pending: money(total(own.filter((p) => p.status === 'pending'))),
      byMonth,
    }
  })
}
