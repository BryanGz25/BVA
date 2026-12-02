import type { Request, Response } from 'express'
import { Op, fn, col } from 'sequelize'
import { costUsd } from 'bva-agents'
import { config } from '../config/env.js'
import { AgentOrder, AgentPayment, AgentProduct, AgentQuota, AgentRun, AgentSubscription, Tenant } from '../models/index.js'
import { pauseSubscription, processGatewayEvent, resumeSubscription } from '../services/agentBilling.js'
import { productView } from '../services/agentCatalog.js'
import { activeLicenseSources, grantCourtesy, orderView, quotaView, subscriptionView } from '../services/agentCommerce.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { bodyOf } from '../utils/validate.js'
import type { Id } from '../models/shared.js'

const ID = /^\d{1,19}$/
const CODE = /^[a-z0-9_]{1,40}$/

const monthStart = (now: Date) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))

async function tenantNames(ids: Id[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.map(String))]
  if (!unique.length) return new Map()
  const rows = await Tenant.findAll({ where: { id: { [Op.in]: unique } }, attributes: ['id', 'name'] })
  return new Map(rows.map((t) => [String(t.id), t.name]))
}

/** Costo estimado de la IA del mes en colones, con las tarifas de hora pico (por prudencia). */
async function aiCostThisMonth(now: Date): Promise<number> {
  const row = (await AgentRun.findOne({
    attributes: [
      [fn('SUM', col('prompt_tokens')), 'prompt'],
      [fn('SUM', col('completion_tokens')), 'completion'],
      [fn('SUM', col('cache_hit_tokens')), 'hit'],
    ],
    where: { executedAt: { [Op.gte]: monthStart(now) } },
    raw: true,
  })) as unknown as { prompt: string | null; completion: string | null; hit: string | null } | null
  const prompt = Number(row?.prompt ?? 0)
  const hit = Number(row?.hit ?? 0)
  const usd = costUsd({ miss: Math.max(prompt - hit, 0), hit, output: Number(row?.completion ?? 0) })
  return Math.round(usd * config.payments.crcPerUsd * 100) / 100
}

/**
 * GET /api/admin/agent-sales — catálogo con precios, cifras del mes, suscripciones, compras
 * recientes y consumo de cada empresa.
 */
export async function getAgentSales(_req: Request, res: Response): Promise<void> {
  const now = new Date()
  const [products, subs, orders, quotas, paidThisMonth, aiCost] = await Promise.all([
    AgentProduct.findAll({ order: [['kind', 'ASC'], ['code', 'ASC']] }),
    AgentSubscription.findAll({ order: [['id', 'DESC']], limit: 200 }),
    AgentOrder.findAll({ order: [['id', 'DESC']], limit: 50 }),
    AgentQuota.findAll({ order: [['tenantId', 'ASC'], ['agentCode', 'ASC']], limit: 500 }),
    AgentPayment.sum('subtotal', { where: { status: 'paid', paidAt: { [Op.gte]: monthStart(now) } } }),
    aiCostThisMonth(now),
  ])
  const names = await tenantNames([...subs, ...orders, ...quotas].map((r) => r.tenantId))
  const live = subs.filter((s) => s.status === 'active' || s.status === 'grace')
  const withTenant = <T extends object>(tenantId: Id, view: T) => ({ ...view, tenantId: String(tenantId), tenantName: names.get(String(tenantId)) ?? '—' })
  res.json({
    purchaseProvider: config.payments.gateway?.provider ?? null,
    summary: {
      activeSubscriptions: live.length,
      inGrace: subs.filter((s) => s.status === 'grace').length,
      paused: subs.filter((s) => s.status === 'paused').length,
      monthlyRecurring: live.reduce((sum, s) => sum + Number(s.subtotal), 0).toFixed(2),
      revenueThisMonth: Number(paidThisMonth ?? 0).toFixed(2),
      aiCostThisMonth: aiCost.toFixed(2),
      ordersInReview: orders.filter((o) => o.status === 'review').length,
    },
    products: products.map(productView),
    subscriptions: subs.map((s) => withTenant(s.tenantId, subscriptionView(s))),
    orders: orders.map((o) => withTenant(o.tenantId, { ...orderView(o), reviewReason: o.reviewReason ?? null })),
    quotas: quotas.map((q) => withTenant(q.tenantId, quotaView(q, null))),
  })
}

/** PUT /api/admin/agent-sales/products/:id  { price?, includedRuns?, isActive? } — sin IVA. */
export async function putProduct(req: Request, res: Response): Promise<void> {
  if (!ID.test(String(req.params.id))) throw new HttpError(404, 'Producto no encontrado')
  const body = bodyOf(req)
  const changes: Partial<Pick<AgentProduct, 'price' | 'includedRuns' | 'isActive'>> = {}
  if (body.price !== undefined) {
    const price = Number(body.price)
    if (!Number.isFinite(price) || price < 0 || price > 10_000_000) throw new HttpError(400, 'Precio no válido')
    changes.price = price.toFixed(2)
  }
  if (body.includedRuns !== undefined) {
    const runs = Number(body.includedRuns)
    if (!Number.isInteger(runs) || runs < 0 || runs > 1_000_000) throw new HttpError(400, 'Ejecuciones no válidas')
    changes.includedRuns = runs
  }
  if (body.isActive !== undefined) {
    if (typeof body.isActive !== 'boolean') throw new HttpError(400, 'isActive debe ser verdadero o falso')
    changes.isActive = body.isActive
  }
  if (!Object.keys(changes).length) throw new HttpError(400, 'Nada que cambiar')
  const product = await audited(req, async (transaction) => {
    const p = await AgentProduct.findByPk(req.params.id as string, { transaction })
    if (!p) throw new HttpError(404, 'Producto no encontrado')
    const before = { price: p.price, includedRuns: p.includedRuns, isActive: p.isActive }
    await p.update(changes, { transaction })
    return { result: p, entry: { action: 'agents.product.update', entityType: 'agent_product', entityId: p.id, metadata: { before, after: changes } } }
  })
  res.json({ product: productView(product) })
}

/** POST /api/admin/agent-sales/subscriptions/:id/pause y /resume — decisión de BVA. */
export const postPause = (pause: boolean) => async (req: Request, res: Response): Promise<void> => {
  if (!ID.test(String(req.params.id))) throw new HttpError(404, 'Suscripción no encontrada')
  const sub = await audited(req, async (transaction) => {
    const s = await AgentSubscription.findByPk(req.params.id as string, { transaction, lock: transaction.LOCK.UPDATE })
    if (!s || s.status === 'cancelled') throw new HttpError(404, 'Suscripción no encontrada')
    if (pause && s.status === 'paused') throw new HttpError(409, 'Ya está pausada')
    if (!pause && s.status !== 'paused') throw new HttpError(409, 'Solo se reactiva una suscripción pausada')
    if (pause) await pauseSubscription(s, 'admin', transaction)
    else await resumeSubscription(s, transaction)
    return {
      result: s,
      entry: { action: pause ? 'agents.subscription.pause' : 'agents.subscription.reactivate', tenantId: s.tenantId, entityType: 'agent_subscription', entityId: s.id },
    }
  })
  res.json({ subscription: subscriptionView(sub) })
}

/** POST /api/admin/agent-sales/courtesy  { tenantId, agentCode, months (1–12), runs? } — regalar un agente. */
export async function postCourtesy(req: Request, res: Response): Promise<void> {
  const body = bodyOf(req)
  const tenantId = String(body.tenantId ?? '')
  const agentCode = String(body.agentCode ?? '')
  const months = Number(body.months)
  const runs = body.runs === undefined || body.runs === null ? null : Number(body.runs)
  if (!ID.test(tenantId)) throw new HttpError(400, 'Empresa no válida')
  if (!CODE.test(agentCode)) throw new HttpError(400, 'Agente no válido')
  if (!Number.isInteger(months) || months < 1 || months > 12) throw new HttpError(400, 'Meses: de 1 a 12')
  if (runs !== null && (!Number.isInteger(runs) || runs < 1 || runs > 100_000)) throw new HttpError(400, 'Ejecuciones no válidas')
  if (!(await Tenant.findByPk(tenantId))) throw new HttpError(404, 'Empresa no encontrada')
  if ((await activeLicenseSources(tenantId)).has(agentCode)) throw new HttpError(409, 'La empresa ya tiene este agente activo')
  const license = await audited(req, async (transaction) => {
    const l = await grantCourtesy(tenantId, agentCode, months, runs, transaction)
    return { result: l, entry: { action: 'agents.courtesy.grant', tenantId, entityType: 'agent_license', entityId: l.id, metadata: { agentCode, months, runs } } }
  })
  res.status(201).json({ license: { id: license.id, agentCode, activeUntil: license.activeUntil } })
}

/**
 * POST /api/admin/agent-sales/subscriptions/:id/simulate  { outcome: 'paid' | 'failed' }
 * Solo con la pasarela simulada: simula el cobro de renovación para probar gracia y pausa.
 */
export async function postSimulateRenewal(req: Request, res: Response): Promise<void> {
  const outcome = bodyOf(req).outcome
  if (outcome !== 'paid' && outcome !== 'failed') throw new HttpError(400, 'Resultado no válido')
  if (!ID.test(String(req.params.id))) throw new HttpError(404, 'Suscripción no encontrada')
  const sub = await AgentSubscription.findOne({ where: { id: req.params.id, provider: 'simulated' } })
  if (!sub) throw new HttpError(404, 'Suscripción no encontrada')
  const at = new Date()
  await processGatewayEvent(
    {
      id: `sim_renew_${sub.id}_${outcome}_${at.getTime()}`,
      type: outcome === 'paid' ? 'renewal.paid' : 'renewal.failed',
      mode: 'test',
      subscriptionRef: sub.providerRef,
      paymentRef: `sim_pay_${sub.id}_${at.getTime()}`,
      occurredAt: at,
    },
    'simulated',
  )
  res.json({ subscription: subscriptionView(await sub.reload()) })
}
