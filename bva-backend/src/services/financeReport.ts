import type { SubscriptionPayment } from '../models/billing.js'
import type { Subscription } from '../models/Subscription.js'
import { todayIn } from '../utils/tenantData.js'
import { lastMonths } from './billingService.js'

const ZONE = 'America/Costa_Rica'
const DAY_MS = 86_400_000
const cents = (value: string | number) => Math.round(Number(value) * 100)
const money = (value: number) => (value / 100).toFixed(2)
const dayOf = (date: Date | string) => (typeof date === 'string' ? date.slice(0, 10) : todayIn(ZONE, date))
const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS)
const monthEnd = (month: string) => {
  const [year = 0, m = 1] = month.split('-').map(Number)
  return new Date(Date.UTC(year, m, 0)).toISOString().slice(0, 10)
}
const monthly = (s: Subscription) => Math.round(cents(s.price) / (s.billingCycle === 'yearly' ? 12 : 1))

/** Atraso de cobro por antigüedad: los 5 primeros días son la gracia (la empresa aún trabaja). */
export const AGING_BUCKETS = [
  { id: '1-5', min: 1, max: 5 },
  { id: '6-30', min: 6, max: 30 },
  { id: '31-60', min: 31, max: 60 },
  { id: '61-90', min: 61, max: 90 },
  { id: '90+', min: 91, max: Infinity },
] as const

/**
 * Finanzas por moneda: recurrente mensual (MRR) y bajas de los últimos meses, cuentas por cobrar
 * por antigüedad y pagos por confirmar. El historial se estima con la fecha de alta y de
 * cancelación de cada suscripción (las de prueba no suman). Todo en céntimos.
 */
export function financeReport(subscriptions: Subscription[], pending: SubscriptionPayment[], now = new Date(), months = 12) {
  const today = todayIn(ZONE, now)
  const list = lastMonths(months, now)
  const currencies = [...new Set(['CRC', ...subscriptions.map((s) => s.currency), ...pending.map((p) => p.currency)])]
  return currencies.map((currency) => {
    const own = subscriptions.filter((s) => s.currency === currency)
    const paying = own.filter((s) => s.status !== 'trialing')
    const startDay = (s: Subscription) => dayOf(s.createdAt)
    const endDay = (s: Subscription) => (s.cancelledAt ? dayOf(s.cancelledAt) : null)
    const aliveOn = (s: Subscription, day: string) => startDay(s) <= day && (endDay(s) === null || endDay(s)! > day)

    const history = list.map((month) => {
      const start = `${month}-01`
      const end = month === list.at(-1) ? today : monthEnd(month)
      const atStart = paying.filter((s) => startDay(s) < start && (endDay(s) === null || endDay(s)! >= start))
      const cancelled = paying.filter((s) => endDay(s) !== null && endDay(s)! >= start && endDay(s)! <= end).length
      const alive = paying.filter((s) => aliveOn(s, end))
      return {
        month,
        mrr: money(alive.reduce((sum, s) => sum + monthly(s), 0)),
        active: alive.length,
        added: paying.filter((s) => startDay(s) >= start && startDay(s) <= end).length,
        cancelled,
        churnPercent: atStart.length ? Math.round((cancelled / atStart.length) * 1000) / 10 : null,
      }
    })

    const overdue = own
      .filter((s) => s.status !== 'cancelled' && s.currentPeriodEnd < today && cents(s.price) > 0)
      .map((s) => ({ subscriptionId: s.id, tenantId: s.tenantId, plan: s.plan, days: daysBetween(s.currentPeriodEnd, today), amount: cents(s.price) }))
    const aging = AGING_BUCKETS.map((b) => {
      const inside = overdue.filter((o) => o.days >= b.min && o.days <= b.max)
      return { bucket: b.id, count: inside.length, amount: money(inside.reduce((sum, o) => sum + o.amount, 0)) }
    })
    const mine = pending.filter((p) => p.currency === currency)
    const current = history.at(-1)!
    return {
      currency,
      mrr: current.mrr,
      arr: money(cents(current.mrr) * 12),
      arpa: current.active ? money(Math.round(cents(current.mrr) / current.active)) : '0.00',
      history,
      aging,
      receivable: money(overdue.reduce((sum, o) => sum + o.amount, 0)),
      overdue: overdue
        .sort((a, b) => b.days - a.days)
        .slice(0, 10)
        .map((o) => ({ ...o, amount: money(o.amount) })),
      pendingPayments: {
        count: mine.length,
        total: money(mine.reduce((sum, p) => sum + cents(p.amount), 0)),
        oldestDays: mine.length ? Math.max(...mine.map((p) => daysBetween(dayOf(p.createdAt), today))) : 0,
      },
    }
  })
}
