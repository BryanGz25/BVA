import { Op, col, fn, type WhereOptions } from 'sequelize'
import { AgentRun, PageVisit, User } from '../models/index.js'
import { SubscriptionPayment } from '../models/billing.js'
import { Subscription } from '../models/Subscription.js'
import { Session } from '../models/security.js'
import { TenantModule } from '../models/platform.js'
import type { Id } from '../models/shared.js'
import { todayIn } from '../utils/tenantData.js'
import { dueWhere } from './billingService.js'

const ZONE = 'America/Costa_Rica'
const DAY_MS = 86_400_000
const num = (value: unknown) => Number(value ?? 0) || 0
const daysAgo = (today: string, days: number) => new Date(new Date(`${today}T00:00:00.000Z`).getTime() - days * DAY_MS).toISOString().slice(0, 10)

export type BillingFilter = 'grace' | 'expired' | 'pending'
export type PlanFilter = 'starter' | 'growth' | 'pro' | 'none'

/**
 * Filtro de plan y cobro para la lista de empresas: `include` son los únicos ids posibles (null = sin
 * restricción) y `exclude` los que no pueden salir ("sin plan" excluye a quien tiene suscripción viva).
 */
export async function tenantFilter(plan?: PlanFilter, billing?: BillingFilter): Promise<{ include: string[] | null; exclude: string[] }> {
  const live = { status: { [Op.ne]: 'cancelled' } }
  const ids = async (where: WhereOptions) => (await Subscription.findAll({ where, attributes: ['tenantId'] })).map((s) => String(s.tenantId))
  const sets: string[][] = []
  if (plan && plan !== 'none') sets.push(await ids({ ...live, plan }))
  if (billing === 'grace' || billing === 'expired') sets.push(await ids(dueWhere(billing)))
  if (billing === 'pending') {
    sets.push((await SubscriptionPayment.findAll({ where: { status: 'pending' }, attributes: ['tenantId'] })).map((p) => String(p.tenantId)))
  }
  const include = sets.length ? [...new Set(sets.reduce((a, b) => a.filter((id) => b.includes(id))))] : null
  return { include, exclude: plan === 'none' ? await ids(live) : [] }
}

/** Uso por empresa para la lista: personas, último ingreso, visitas y corridas de IA de 30 días. */
export async function usageSummaries(tenantIds: Id[], today = todayIn(ZONE)) {
  const ids = tenantIds.map(String)
  const where = { tenantId: { [Op.in]: ids } }
  const from = daysAgo(today, 29)
  const since = new Date(`${from}T00:00:00.000Z`)
  const [people, visits, runs] = await Promise.all([
    User.findAll({
      attributes: ['tenantId', [fn('COUNT', col('id')), 'total'], [fn('MAX', col('last_login_at')), 'lastLogin']],
      where: { ...where, status: { [Op.ne]: 'disabled' } },
      group: ['tenantId'],
      raw: true,
    }),
    PageVisit.findAll({ attributes: ['tenantId', [fn('SUM', col('views')), 'total']], where: { ...where, day: { [Op.gte]: from } }, group: ['tenantId'], raw: true }),
    AgentRun.findAll({ attributes: ['tenantId', [fn('COUNT', col('id')), 'total']], where: { ...where, executedAt: { [Op.gte]: since } }, group: ['tenantId'], raw: true }),
  ])
  type Row = { tenantId: unknown; total: unknown; lastLogin?: unknown }
  const index = (rows: unknown) => new Map((rows as Row[]).map((r) => [String(r.tenantId), r]))
  const [p, v, r] = [index(people), index(visits), index(runs)]
  return (tenantId: Id) => {
    const key = String(tenantId)
    const last = p.get(key)?.lastLogin
    return {
      usage: {
        users: num(p.get(key)?.total),
        lastLoginAt: last ? new Date(String(last)).toISOString() : null,
        visits30: num(v.get(key)?.total),
        aiRuns30: num(r.get(key)?.total),
      },
    }
  }
}

/** Resumen de una empresa: personas, sesiones, visitas por día, IA, módulos y cobros. */
export async function tenantOverview(tenantId: Id, today = todayIn(ZONE)) {
  const id = String(tenantId)
  const from = daysAgo(today, 29)
  const since = new Date(`${from}T00:00:00.000Z`)
  const now = new Date()
  const [peopleRows, sessions, visitRows, runs, tokens, modules, paid, pending] = await Promise.all([
    User.findAll({ attributes: ['status', [fn('COUNT', col('id')), 'total']], where: { tenantId: id }, group: ['status'], raw: true }),
    Session.count({ where: { tenantId: id, revokedAt: null, expiresAt: { [Op.gt]: now } } }),
    PageVisit.findAll({ attributes: ['day', [fn('SUM', col('views')), 'total']], where: { tenantId: id, day: { [Op.gte]: from } }, group: ['day'], raw: true }),
    AgentRun.count({ where: { tenantId: id, executedAt: { [Op.gte]: since } } }),
    AgentRun.sum('promptTokens', { where: { tenantId: id, executedAt: { [Op.gte]: since } } }),
    TenantModule.enabledKeys(id),
    SubscriptionPayment.sum('amount', { where: { tenantId: id, status: 'paid' } }),
    SubscriptionPayment.count({ where: { tenantId: id, status: 'pending' } }),
  ])
  const people = Object.fromEntries((peopleRows as unknown as Array<{ status: string; total: unknown }>).map((r) => [r.status, num(r.total)]))
  const lastLogin = await User.max('lastLoginAt', { where: { tenantId: id } })
  const perDay = new Map((visitRows as unknown as Array<{ day: string; total: unknown }>).map((r) => [String(r.day).slice(0, 10), num(r.total)]))
  const byDay = Array.from({ length: 30 }, (_, i) => {
    const day = daysAgo(today, 29 - i)
    return { day, views: perDay.get(day) ?? 0 }
  })
  return {
    people: { active: people.active ?? 0, invited: people.invited ?? 0, disabled: people.disabled ?? 0 },
    lastLoginAt: lastLogin ? new Date(String(lastLogin)).toISOString() : null,
    openSessions: sessions,
    visits: { last30: byDay.reduce((sum, d) => sum + d.views, 0), byDay },
    ai: { runs30: runs, promptTokens30: num(tokens) },
    modules: modules.length,
    billing: { paidTotal: num(paid), pendingPayments: pending },
  }
}
