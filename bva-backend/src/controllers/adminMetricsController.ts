import type { Request, Response } from 'express'
import { Op, col, fn } from 'sequelize'
import { Agent, AgentLicense, AgentRun, AgentSubscription, PageVisit, Subscription, Tenant, User } from '../models/index.js'
import { todayIn } from '../utils/tenantData.js'
import { reliabilityByAgent } from '../services/agentReliability.js'
import { catalogAlerts } from '../services/catalogStatus.js'

const ZONE = 'America/Costa_Rica'
const DAY_MS = 86_400_000
const dayOffset = (today: string, days: number) => new Date(new Date(`${today}T00:00:00.000Z`).getTime() + days * DAY_MS).toISOString().slice(0, 10)
const num = (value: unknown) => Number(value ?? 0) || 0

/** Visitas: hoy, 7 y 30 días (con los 30 anteriores para comparar), por día y las páginas más vistas. */
async function visits(today: string) {
  const from30 = dayOffset(today, -29)
  const from60 = dayOffset(today, -59)
  const sumBetween = async (from: string, to: string, extra = {}) => num(await PageVisit.sum('views', { where: { day: { [Op.between]: [from, to] }, ...extra } }))
  const [today1, last7, last30, previous30, bva30, byDayRows, pageRows, siteRows] = await Promise.all([
    sumBetween(today, today),
    sumBetween(dayOffset(today, -6), today),
    sumBetween(from30, today),
    sumBetween(from60, dayOffset(today, -30)),
    sumBetween(from30, today, { site: 'bva' }),
    PageVisit.findAll({ attributes: ['day', [fn('SUM', col('views')), 'total']], where: { day: { [Op.between]: [from30, today] } }, group: ['day'], raw: true }),
    PageVisit.findAll({
      attributes: ['path', [fn('SUM', col('views')), 'total']],
      where: { site: 'bva', day: { [Op.between]: [from30, today] } },
      group: ['path'],
      order: [[fn('SUM', col('views')), 'DESC']],
      limit: 8,
      raw: true,
    }),
    PageVisit.findAll({
      attributes: ['site', [fn('SUM', col('views')), 'total']],
      where: { site: { [Op.ne]: 'bva' }, day: { [Op.between]: [from30, today] } },
      group: ['site'],
      order: [[fn('SUM', col('views')), 'DESC']],
      limit: 8,
      raw: true,
    }),
  ])
  const perDay = new Map((byDayRows as unknown as Array<{ day: string; total: unknown }>).map((r) => [String(r.day).slice(0, 10), num(r.total)]))
  const sites = siteRows as unknown as Array<{ site: string; total: unknown }>
  const names = new Map(
    (await Tenant.findAll({ where: { slug: { [Op.in]: sites.map((s) => s.site) } }, attributes: ['slug', 'name'] })).map((t) => [t.slug, t.name]),
  )
  return {
    today: today1,
    last7,
    last30,
    previous30,
    bva30,
    clientSites30: last30 - bva30,
    byDay: Array.from({ length: 30 }, (_, i) => {
      const day = dayOffset(from30, i)
      return { day, views: perDay.get(day) ?? 0 }
    }),
    topPages: (pageRows as unknown as Array<{ path: string; total: unknown }>).map((r) => ({ path: r.path, views: num(r.total) })),
    topSites: sites.map((s) => ({ slug: s.site, name: names.get(s.site) ?? s.site, views: num(s.total) })),
  }
}

/** Suscripciones por estado y por plan, pruebas por vencer y empresas nuevas. */
async function subscriptions(today: string) {
  const [all, trialsEnding, newTenants30, tenantsByIndustry] = await Promise.all([
    Subscription.findAll({ attributes: ['status', 'plan'], where: { status: { [Op.ne]: 'cancelled' } } }),
    Subscription.count({ where: { status: 'trialing', currentPeriodEnd: { [Op.between]: [today, dayOffset(today, 7)] } } }),
    Tenant.count({ where: { isPlatform: false, createdAt: { [Op.gte]: new Date(`${dayOffset(today, -29)}T00:00:00.000Z`) } } }),
    Tenant.findAll({ attributes: ['industry', [fn('COUNT', col('id')), 'total']], where: { isPlatform: false }, group: ['industry'], raw: true }),
  ])
  const tally = (key: 'status' | 'plan') => {
    const out: Record<string, number> = {}
    for (const s of all) out[s[key]] = (out[s[key]] ?? 0) + 1
    return out
  }
  const byStatus = tally('status')
  const paying = (byStatus.active ?? 0) + (byStatus.past_due ?? 0)
  return {
    total: all.length,
    byStatus,
    byPlan: tally('plan'),
    trialsEnding7: trialsEnding,
    newTenants30,
    trialConversion: paying + (byStatus.trialing ?? 0) ? Math.round((paying / (paying + (byStatus.trialing ?? 0))) * 100) : 0,
    byIndustry: Object.fromEntries((tenantsByIndustry as unknown as Array<{ industry: string; total: unknown }>).map((r) => [r.industry, num(r.total)])),
  }
}

/** Uso de IA: empresas que la usaron, ejecuciones, resultado y agentes más usados. */
async function ai(today: string) {
  const since = new Date(`${dayOffset(today, -29)}T00:00:00.000Z`)
  const now = new Date()
  const [tenantsUsing, runs, byResult, byAgent, withLicense, withSubscription, tokens] = await Promise.all([
    AgentRun.count({ distinct: true, col: 'tenantId', where: { executedAt: { [Op.gte]: since } } }),
    AgentRun.count({ where: { executedAt: { [Op.gte]: since } } }),
    AgentRun.findAll({ attributes: ['result', [fn('COUNT', col('id')), 'total']], where: { executedAt: { [Op.gte]: since } }, group: ['result'], raw: true }),
    AgentRun.findAll({
      attributes: ['agentId', [fn('COUNT', col('id')), 'total']],
      where: { executedAt: { [Op.gte]: since } },
      group: ['agentId'],
      order: [[fn('COUNT', col('id')), 'DESC']],
      limit: 6,
      raw: true,
    }),
    AgentLicense.count({
      distinct: true,
      col: 'tenantId',
      where: { activeFrom: { [Op.lte]: now }, [Op.or]: [{ activeUntil: null }, { activeUntil: { [Op.gt]: now } }] },
    }),
    AgentSubscription.count({ distinct: true, col: 'tenantId', where: { status: { [Op.in]: ['active', 'grace'] } } }),
    AgentRun.sum('promptTokens', { where: { executedAt: { [Op.gte]: since } } }),
  ])
  const reliability = await reliabilityByAgent({ executedAt: { [Op.gte]: since } })
  const agentRows = byAgent as unknown as Array<{ agentId: unknown; total: unknown }>
  const agents = new Map(
    (await Agent.findAll({ where: { id: { [Op.in]: agentRows.map((r) => String(r.agentId)) } }, attributes: ['id', 'code', 'name'] })).map((a) => [String(a.id), a]),
  )
  return {
    tenantsUsing30: tenantsUsing,
    tenantsWithLicense: withLicense,
    tenantsWithSubscription: withSubscription,
    runs30: runs,
    promptTokens30: num(tokens),
    byResult: Object.fromEntries((byResult as unknown as Array<{ result: string; total: unknown }>).map((r) => [r.result, num(r.total)])),
    /** «revisar» separado en aprobación por diseño y verificación fallida. */
    reliability: reliability.total,
    reliabilityByAgent: reliability.byAgent,
    topAgents: agentRows.map((r) => {
      const agent = agents.get(String(r.agentId))
      return { code: agent?.code ?? String(r.agentId), name: agent?.name ?? String(r.agentId), runs: num(r.total) }
    }),
  }
}

/** Personas de las empresas: cuántas hay y cuántas entraron en la última semana. */
async function people() {
  const weekAgo = new Date(Date.now() - 7 * DAY_MS)
  const [active, recent] = await Promise.all([
    User.count({ where: { status: 'active' } }),
    User.count({ where: { status: 'active', lastLoginAt: { [Op.gte]: weekAgo } } }),
  ])
  return { active, activeLast7: recent }
}

/** GET /api/admin/metrics — cifras del negocio para el inicio del panel. Solo agregados. */
export async function metrics(_req: Request, res: Response): Promise<void> {
  const today = todayIn(ZONE)
  const [v, s, a, p] = await Promise.all([visits(today), subscriptions(today), ai(today), people()])
  res.json({ today, visits: v, subscriptions: s, ai: a, people: p })
}

/** GET /admin/agents/catalog-alerts — empresas con bot o agentes de catálogo y sin productos ni servicios. */
export async function catalogAlertList(_req: Request, res: Response): Promise<void> {
  res.json({ tenants: await catalogAlerts() })
}
