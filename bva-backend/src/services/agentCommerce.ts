import { Op, UniqueConstraintError, type Transaction } from 'sequelize'
import { AGENT_TERMS_VERSION } from '../config/agentCatalog.js'
import { config } from '../config/env.js'
import { Agent, AgentLicense, AgentOrder, AgentPayment, AgentProduct, AgentQuota, AgentSubscription, AgentTrial } from '../models/index.js'
import type { GatewayName, ProductKind } from '../models/agentCommerce.js'
import type { Id } from '../models/shared.js'
import { HttpError } from '../utils/httpError.js'
import { agentName, amounts, productView, sellableAgentCodes } from './agentCatalog.js'
import { addMonth, monthlyRuns, setQuota } from './agentQuota.js'
import { availableGateways, gatewayNamed } from './paymentGateway.js'

const MAX_EXTRA_BLOCKS = 10

/** Agentes con licencia vigente de la empresa y de dónde viene cada una. */
export async function activeLicenseSources(tenantId: Id, now = new Date(), transaction?: Transaction): Promise<Map<string, AgentLicense['source']>> {
  const rows = await AgentLicense.findAll({
    where: { tenantId, ...AgentLicense.activeAt(now) },
    include: [{ model: Agent, attributes: ['code'] }],
    order: [['id', 'DESC']],
    transaction,
  })
  const map = new Map<string, AgentLicense['source']>()
  for (const row of rows) {
    const code = (row as unknown as { Agent: { code: string } }).Agent.code
    if (!map.has(code)) map.set(code, row.source)
  }
  return map
}

/** Agentes ya cubiertos por una suscripción pagada que no está cancelada. */
async function paidCodes(tenantId: Id, transaction?: Transaction): Promise<Set<string>> {
  const subs = await AgentSubscription.findAll({ where: { tenantId, status: { [Op.ne]: 'cancelled' } }, transaction })
  return new Set(subs.flatMap((s) => s.agentCodes))
}

/* ───────────── Compra ───────────── */

export type OrderRequest = {
  tenantId: Id
  userId: Id
  kind: ProductKind
  code: string
  /** Solo ejecuciones extra: para qué agente. */
  agentCode?: string
  /** Solo ejecuciones extra: cuántos bloques (1 a 10). */
  quantity?: number
  termsVersion: string
  returnUrl: string
  /** Con qué pasarela paga (ONVO o PayPal). Sin indicar: la principal. */
  provider?: GatewayName
}

/**
 * Crea la compra con los montos calculados aquí (nunca los que mande el navegador) y pide a la
 * pasarela el cobro. Si ya hay una compra abierta de lo mismo, la devuelve en vez de duplicarla.
 */
export async function createOrder(request: OrderRequest, now = new Date()): Promise<AgentOrder> {
  const gateways = availableGateways()
  if (!gateways.length) throw new HttpError(503, 'La compra en línea no está disponible. Escríbanos y la activamos a mano.', { code: 'gateway_disabled' })
  const gateway = request.provider ? gatewayNamed(request.provider) : gateways[0]!
  if (!gateway) throw new HttpError(409, 'Esa forma de pago no está disponible. Elija otra.', { code: 'gateway_unavailable' })
  if (request.termsVersion !== AGENT_TERMS_VERSION) {
    throw new HttpError(409, 'Los términos de contratación cambiaron. Recargue la página y acéptelos de nuevo.', { code: 'terms_outdated' })
  }

  const product = await AgentProduct.findOne({ where: { kind: request.kind, code: request.code, isActive: true } })
  if (!product) throw new HttpError(404, 'Ese producto no está a la venta')

  let agentCodes = product.agentCodes
  let quantity = 1
  let extraRuns = 0
  if (request.kind === 'extra_runs') {
    const code = request.agentCode ?? ''
    const source = (await activeLicenseSources(request.tenantId, now)).get(code)
    if (!source) throw new HttpError(409, 'Solo se compran ejecuciones extra para un agente con licencia vigente')
    if (source === 'trial') throw new HttpError(409, 'La prueba gratuita no admite ejecuciones extra: contrate el agente')
    quantity = request.quantity ?? 1
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_EXTRA_BLOCKS) throw new HttpError(400, `Cantidad: de 1 a ${MAX_EXTRA_BLOCKS} bloques`)
    agentCodes = [code]
    extraRuns = product.includedRuns * quantity
  } else {
    const covered = await paidCodes(request.tenantId)
    if (agentCodes.every((c) => covered.has(c))) throw new HttpError(409, 'Ya tiene contratado todo lo que incluye este producto')
  }

  const openKey = `${request.tenantId}:${gateway.name}:${request.kind}:${request.code}:${agentCodes.join(',')}`.slice(0, 100)
  const open = await AgentOrder.findOne({ where: { openKey, status: 'pending', expiresAt: { [Op.gt]: now } } })
  if (open) return withCheckout(open)
  // Una compra abierta ya vencida libera su llave. Va aparte de la creación: hacer ambas en la misma
  // transacción provoca interbloqueos en MySQL cuando llegan dos compras a la vez (doble clic).
  await AgentOrder.update({ status: 'expired', openKey: null }, { where: { openKey, status: 'pending', expiresAt: { [Op.lte]: now } } })

  let order: AgentOrder
  try {
    order = await AgentOrder.create({
      tenantId: request.tenantId,
      userId: request.userId,
      kind: request.kind,
      productCode: product.code,
      agentCodes,
      quantity,
      extraRuns,
      ...amounts(product.price, quantity),
      provider: gateway.name,
      mode: gateway.mode,
      openKey,
      termsVersion: request.termsVersion,
      expiresAt: new Date(now.getTime() + config.payments.orderTtlHours * 3_600_000),
    })
  } catch (error) {
    if (!(error instanceof UniqueConstraintError)) throw error
    // Otra petición igual se adelantó: se devuelve esa misma compra.
    const winner = await AgentOrder.findOne({ where: { openKey, status: 'pending' } })
    if (!winner) throw new HttpError(409, 'Ya hay una compra en curso de este producto')
    return withCheckout(winner)
  }

  try {
    const checkout = await gateway.createCheckout(order, request.returnUrl)
    return await order.update({
      providerRef: checkout.providerRef,
      providerPaymentRef: checkout.paymentRef ?? null,
      checkoutUrl: checkout.checkoutUrl,
      chargeAmount: checkout.charge?.amount ?? null,
      chargeCurrency: checkout.charge?.currency ?? null,
    })
  } catch (error) {
    await order.update({ status: 'failed', openKey: null })
    throw error
  }
}

/**
 * Una compra abierta que otra petición todavía está registrando en la pasarela puede no tener
 * enlace de pago aún: se espera un momento (máximo unos 3 s) antes de devolverla.
 */
async function withCheckout(order: AgentOrder): Promise<AgentOrder> {
  for (let i = 0; i < 15 && !order.checkoutUrl && order.status === 'pending'; i++) {
    await new Promise((resolve) => setTimeout(resolve, 200))
    await order.reload()
  }
  if (!order.checkoutUrl) throw new HttpError(409, 'Ya hay una compra en curso de este producto. Inténtelo de nuevo en unos segundos.')
  return order
}

/* ───────────── Prueba gratuita ───────────── */

/** Una prueba por empresa: un agente, con días y ejecuciones limitados. Sin pago ni tarjeta. */
export async function startTrial(tenantId: Id, userId: Id, agentCode: string, now = new Date()): Promise<AgentTrial> {
  if (!sellableAgentCodes().includes(agentCode)) throw new HttpError(404, 'Ese agente no está disponible para prueba')
  if ((await activeLicenseSources(tenantId, now)).has(agentCode)) throw new HttpError(409, 'Ya tiene este agente activo')
  const agent = await Agent.findOne({ where: { code: agentCode, isActive: true } })
  if (!agent) throw new HttpError(404, 'Ese agente no está disponible para prueba')
  const endsAt = new Date(now.getTime() + config.payments.trialDays * 86_400_000)
  try {
    return await AgentTrial.sequelize!.transaction(async (transaction) => {
      const trial = await AgentTrial.create({ tenantId, agentCode, runs: config.payments.trialRuns, userId, endsAt }, { transaction })
      await AgentLicense.create({ tenantId, agentId: agent.id, activeFrom: now, activeUntil: endsAt, source: 'trial' }, { transaction })
      await setQuota(tenantId, agentCode, { includedRuns: config.payments.trialRuns, periodStart: now, periodEnd: endsAt }, transaction)
      return trial
    })
  } catch (error) {
    if (error instanceof UniqueConstraintError) throw new HttpError(409, 'Su empresa ya usó la prueba gratuita', { code: 'trial_used' })
    throw error
  }
}

/* ───────────── Cancelar ───────────── */

/** Deja de renovar: el agente sigue hasta el fin del periodo pagado. Se puede deshacer antes. */
export async function setCancelAtPeriodEnd(tenantId: Id, subscriptionId: string, cancel: boolean): Promise<AgentSubscription> {
  if (!/^\d{1,19}$/.test(subscriptionId)) throw new HttpError(404, 'Suscripción no encontrada')
  const sub = await AgentSubscription.findOne({ where: { id: subscriptionId, tenantId } })
  if (!sub || sub.status === 'cancelled') throw new HttpError(404, 'Suscripción no encontrada')
  // La pasarela primero: si falla, no se guarda un cambio que el cobro real no tiene.
  if (cancel !== sub.cancelAtPeriodEnd) {
    const gateway = gatewayNamed(sub.provider)
    if (gateway) {
      await (cancel ? gateway.cancelRecurring(sub.providerRef) : gateway.resumeRecurring(sub.providerRef))
    }
  }
  return sub.update({ cancelAtPeriodEnd: cancel })
}

/* ───────────── Cortesía (super administrador) ───────────── */

/** BVA regala un agente por unos meses, con su cupo mensual (o el que indique). */
export async function grantCourtesy(tenantId: Id, agentCode: string, months: number, runs: number | null, transaction: Transaction, now = new Date()) {
  const agent = await Agent.findOne({ where: { code: agentCode }, transaction })
  if (!agent) throw new HttpError(404, 'Ese agente no existe')
  const activeUntil = addMonth(now, months)
  const license = await AgentLicense.create({ tenantId, agentId: agent.id, activeFrom: now, activeUntil, source: 'courtesy' }, { transaction })
  await setQuota(tenantId, agentCode, { includedRuns: runs ?? (await monthlyRuns(agentCode, transaction)), periodStart: now, periodEnd: addMonth(now) }, transaction)
  return license
}

/* ───────────── Vistas ───────────── */

export const subscriptionView = (s: AgentSubscription) => ({
  id: s.id,
  kind: s.kind,
  productCode: s.productCode,
  agents: s.agentCodes.map((code) => ({ code, name: agentName(code) })),
  subtotal: s.subtotal,
  tax: s.tax,
  total: s.total,
  currency: s.currency,
  status: s.status,
  currentPeriodStart: s.currentPeriodStart,
  currentPeriodEnd: s.currentPeriodEnd,
  graceUntil: s.graceUntil ?? null,
  pausedReason: s.pausedReason ?? null,
  cancelAtPeriodEnd: s.cancelAtPeriodEnd,
  cancelledAt: s.cancelledAt ?? null,
  provider: s.provider,
})

/** La referencia de la pasarela y el enlace de pago solo salen mientras la compra está abierta. */
export const orderView = (o: AgentOrder) => ({
  id: o.id,
  kind: o.kind,
  productCode: o.productCode,
  agents: o.agentCodes.map((code) => ({ code, name: agentName(code) })),
  quantity: o.quantity,
  extraRuns: o.extraRuns,
  subtotal: o.subtotal,
  tax: o.tax,
  total: o.total,
  currency: o.currency,
  status: o.status,
  provider: o.provider,
  /** Lo que cobra la pasarela si no es en colones (PayPal: dólares). */
  charge: o.chargeAmount && o.chargeCurrency ? { amount: o.chargeAmount, currency: o.chargeCurrency } : null,
  checkoutUrl: o.status === 'pending' ? (o.checkoutUrl ?? null) : null,
  expiresAt: o.expiresAt,
  paidAt: o.paidAt ?? null,
  createdAt: o.createdAt,
})

export const quotaView = (q: AgentQuota, source: AgentLicense['source'] | null) => ({
  agentCode: q.agentCode,
  agentName: agentName(q.agentCode),
  source,
  includedRuns: q.includedRuns,
  usedRuns: q.usedRuns,
  extraRuns: q.extraRuns,
  periodStart: q.periodStart,
  periodEnd: q.periodEnd ?? null,
})

export const paymentView = (p: AgentPayment) => ({
  id: p.id,
  orderId: p.orderId,
  subscriptionId: p.subscriptionId ?? null,
  subtotal: p.subtotal,
  tax: p.tax,
  total: p.total,
  currency: p.currency,
  status: p.status,
  paidAt: p.paidAt,
})

/** Todo lo que necesita la tienda del panel de una empresa. */
export async function storeView(tenantId: Id, now = new Date()) {
  const gateways = availableGateways()
  const [products, subscriptions, orders, payments, quotas, trial, sources] = await Promise.all([
    AgentProduct.findAll({ where: { isActive: true }, order: [['kind', 'ASC'], ['price', 'ASC']] }),
    AgentSubscription.findAll({ where: { tenantId }, order: [['id', 'DESC']], limit: 50 }),
    AgentOrder.findAll({ where: { tenantId }, order: [['id', 'DESC']], limit: 20 }),
    AgentPayment.findAll({ where: { tenantId }, order: [['paidAt', 'DESC']], limit: 20 }),
    AgentQuota.findAll({ where: { tenantId }, order: [['agentCode', 'ASC']] }),
    AgentTrial.findOne({ where: { tenantId } }),
    activeLicenseSources(tenantId, now),
  ])
  return {
    purchase: {
      enabled: gateways.length > 0,
      provider: gateways[0]?.name ?? null,
      mode: gateways[0]?.mode ?? null,
      /** Formas de pago a elegir. PayPal cobra en dólares: `crcPerUsd` para mostrar el monto antes de pagar. */
      providers: gateways.map((g) => ({ name: g.name, mode: g.mode })),
      crcPerUsd: config.payments.crcPerUsd,
    },
    taxRate: config.payments.taxRate,
    termsVersion: AGENT_TERMS_VERSION,
    trial: {
      available: !trial,
      days: config.payments.trialDays,
      runs: config.payments.trialRuns,
      used: trial ? { agentCode: trial.agentCode, agentName: agentName(trial.agentCode), endsAt: trial.endsAt } : null,
    },
    products: products.map(productView),
    licensed: [...sources].map(([code, source]) => ({ code, name: agentName(code), source })),
    subscriptions: subscriptions.map(subscriptionView),
    orders: orders.map(orderView),
    payments: payments.map(paymentView),
    quotas: quotas.map((q) => quotaView(q, sources.get(q.agentCode) ?? null)),
  }
}
