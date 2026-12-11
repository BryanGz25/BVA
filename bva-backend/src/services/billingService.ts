import { Op, type Transaction, type WhereOptions } from 'sequelize'
import { daysBefore, SUBSCRIPTION_GRACE_DAYS } from '../middlewares/requireActiveSubscription.js'
import { SubscriptionPayment } from '../models/billing.js'
import { Subscription } from '../models/Subscription.js'
import type { Id } from '../models/shared.js'
import { decimal, todayIn } from '../utils/tenantData.js'

export const DUE_FILTERS = ['grace', 'expired'] as const

/**
 * Suscripciones sin cancelar cuyo periodo ya terminó: `grace` sigue dentro de los días de gracia
 * (la empresa aún trabaja) y `expired` ya los pasó (la empresa quedó sin escritura).
 */
export function dueWhere(due: (typeof DUE_FILTERS)[number], today = todayIn('America/Costa_Rica')): WhereOptions {
  const limit = daysBefore(today, SUBSCRIPTION_GRACE_DAYS)
  return {
    status: { [Op.in]: ['active', 'trialing', 'past_due'] },
    currentPeriodEnd: due === 'grace' ? { [Op.gte]: limit, [Op.lt]: today } : { [Op.lt]: limit },
  }
}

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

/** Avanza el periodo un ciclo y deja la suscripción al día. */
export async function renewSubscription(subscription: Subscription, transaction: Transaction): Promise<void> {
  const start = subscription.currentPeriodEnd
  await subscription.update({ currentPeriodStart: start, currentPeriodEnd: addCycle(start, subscription.billingCycle), status: 'active' }, { transaction })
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

/**
 * Estado de cobro de cada empresa: su suscripción sin cancelar (si tiene), si ya venció y cuántos
 * pagos esperan confirmación. Dos consultas para toda la página, no una por empresa.
 */
export async function billingSummaries(tenantIds: Id[], today = todayIn('America/Costa_Rica')) {
  const where = { tenantId: { [Op.in]: tenantIds.map(String) } }
  const [subscriptions, pending] = await Promise.all([
    Subscription.findAll({ where: { ...where, status: { [Op.ne]: 'cancelled' } } }),
    SubscriptionPayment.findAll({ where: { ...where, status: 'pending' }, attributes: ['tenantId'] }),
  ])
  const limit = daysBefore(today, SUBSCRIPTION_GRACE_DAYS)
  return (tenantId: Id) => {
    const own = subscriptions.find((s) => String(s.tenantId) === String(tenantId))
    const end = own?.currentPeriodEnd
    return {
      subscription: own
        ? { ...subscriptionView(own), due: end! >= today ? null : end! >= limit ? ('grace' as const) : ('expired' as const) }
        : null,
      pendingPayments: pending.filter((p) => String(p.tenantId) === String(tenantId)).length,
    }
  }
}
