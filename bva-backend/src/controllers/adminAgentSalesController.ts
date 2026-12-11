import type { Request, Response } from 'express'
import { Op, fn, col } from 'sequelize'
import { costUsd } from 'bva-agents'
import { config } from '../config/env.js'
import { Agent, AgentOrder, AgentPayment, AgentProduct, AgentQuota, AgentRun, AgentSubscription, Tenant } from '../models/index.js'
import { modelFor } from '../services/agentService.js'
import { pauseSubscription, processGatewayEvent, resumeSubscription } from '../services/agentBilling.js'
import { productView } from '../services/agentCatalog.js'
import { activeLicenseSources, grantCourtesy, orderView, quotaView, subscriptionView } from '../services/agentCommerce.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { defined, validated } from '../middlewares/validateRequest.js'
import type { courtesySchema, productChangesSchema, simulateSchema } from '../validators/agentStore.js'
import type { Id } from '../models/shared.js'


const monthStart = (now: Date) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))

async function tenantNames(ids: Id[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.map(String))]
  if (!unique.length) return new Map()
  const rows = await Tenant.findAll({ where: { id: { [Op.in]: unique } }, attributes: ['id', 'name'] })
  return new Map(rows.map((t) => [String(t.id), t.name]))
}

/**
 * Costo estimado de la IA del mes en colones. Suma por agente y aplica la tarifa del modelo de su
 * nivel (hora pico donde la hay, por prudencia). Es una estimación con los modelos configurados hoy.
 */
async function aiCostThisMonth(now: Date): Promise<number> {
  const rows = (await AgentRun.findAll({
    attributes: [
      'agentId',
      [fn('SUM', col('prompt_tokens')), 'prompt'],
      [fn('SUM', col('completion_tokens')), 'completion'],
      [fn('SUM', col('cache_hit_tokens')), 'hit'],
    ],
    where: { executedAt: { [Op.gte]: monthStart(now) } },
    group: ['agentId'],
    raw: true,
  })) as unknown as Array<{ agentId: Id; prompt: string | null; completion: string | null; hit: string | null }>
  if (!rows.length) return 0
  const agents = await Agent.findAll({ where: { id: rows.map((r) => r.agentId) }, attributes: ['id', 'code'] })
  const codeOf = new Map(agents.map((a) => [String(a.id), a.code]))
  const usd = rows.reduce((sum, row) => {
    const prompt = Number(row.prompt ?? 0)
    const hit = Number(row.hit ?? 0)
    const usage = { miss: Math.max(prompt - hit, 0), hit, output: Number(row.completion ?? 0) }
    return sum + costUsd(usage, modelFor(codeOf.get(String(row.agentId))))
  }, 0)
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
    paypal: config.payments.paypal ? config.payments.paypal.mode : null,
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
  const changes = defined(validated<typeof productChangesSchema>(res))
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
  const { tenantId, agentCode, months, runs } = validated<typeof courtesySchema>(res)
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
  const { outcome } = validated<typeof simulateSchema>(res)
  const sub = await AgentSubscription.findOne({ where: { id: String(req.params.id), provider: 'simulated' } })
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
