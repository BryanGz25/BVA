import { Op, UniqueConstraintError, type Transaction } from 'sequelize'
import { config } from '../config/env.js'
import { Agent, AgentLicense, AgentOrder, AgentPayment, AgentSubscription, PaymentCustomer, PaymentEvent } from '../models/index.js'
import type { GatewayName, PauseReason } from '../models/agentCommerce.js'
import type { Id } from '../models/shared.js'
import { logger } from '../utils/logger.js'
import { addExtraRuns, addMonth, monthlyRuns, setQuota } from './agentQuota.js'
import { isPendingRecurring, paymentGateway, pendingRecurringRef, type GatewayEvent } from './paymentGateway.js'

/* ───────────── Licencias de una suscripción ───────────── */

async function agentIds(codes: readonly string[], transaction: Transaction): Promise<Map<string, Id>> {
  const rows = await Agent.findAll({ where: { code: { [Op.in]: [...codes] } }, attributes: ['id', 'code'], transaction })
  return new Map(rows.map((r) => [r.code, r.id]))
}

/** Licencias pagadas, con cupo nuevo. Termina la prueba gratuita del mismo agente si la había. */
export async function activateSubscription(sub: AgentSubscription, transaction: Transaction, now: Date): Promise<void> {
  const ids = await agentIds(sub.agentCodes, transaction)
  for (const code of sub.agentCodes) {
    const agentId = ids.get(code)
    if (!agentId) continue
    await AgentLicense.update(
      { activeUntil: now },
      { where: { tenantId: sub.tenantId, agentId, source: 'trial', ...AgentLicense.activeAt(now) }, transaction },
    )
    await AgentLicense.create({ tenantId: sub.tenantId, agentId, activeFrom: now, activeUntil: null, source: 'paid', subscriptionId: sub.id }, { transaction })
    await setQuota(sub.tenantId, code, { includedRuns: await monthlyRuns(code, transaction), periodStart: sub.currentPeriodStart, periodEnd: sub.currentPeriodEnd }, transaction)
  }
}

const suspendLicenses = (sub: AgentSubscription, transaction: Transaction, now: Date) =>
  AgentLicense.update({ suspendedAt: now }, { where: { subscriptionId: sub.id, suspendedAt: null }, transaction })

const resumeLicenses = (sub: AgentSubscription, transaction: Transaction) =>
  AgentLicense.update({ suspendedAt: null }, { where: { subscriptionId: sub.id }, transaction })

const endLicenses = (sub: AgentSubscription, transaction: Transaction, now: Date) =>
  AgentLicense.update({ activeUntil: now }, { where: { subscriptionId: sub.id, activeUntil: null }, transaction })

export async function pauseSubscription(sub: AgentSubscription, reason: PauseReason, transaction: Transaction, now = new Date()): Promise<void> {
  await sub.update({ status: 'paused', pausedReason: reason, graceUntil: null }, { transaction })
  await suspendLicenses(sub, transaction, now)
}

export async function resumeSubscription(sub: AgentSubscription, transaction: Transaction): Promise<void> {
  await sub.update({ status: 'active', pausedReason: null, graceUntil: null }, { transaction })
  await resumeLicenses(sub, transaction)
}

export async function closeSubscription(sub: AgentSubscription, transaction: Transaction, now = new Date()): Promise<void> {
  await sub.update({ status: 'cancelled', cancelledAt: now, graceUntil: null }, { transaction })
  await endLicenses(sub, transaction, now)
}

/* ───────────── Avisos de la pasarela ───────────── */

export type EventResult = 'processed' | 'ignored' | 'rejected'

const recordPayment = (order: AgentOrder, sub: AgentSubscription | null, paymentRef: string, at: Date, transaction: Transaction) =>
  AgentPayment.findOrCreate({
    where: { provider: order.provider, providerPaymentRef: paymentRef },
    defaults: {
      tenantId: order.tenantId,
      orderId: order.id,
      subscriptionId: sub?.id ?? null,
      provider: order.provider,
      mode: order.mode,
      providerPaymentRef: paymentRef,
      subtotal: sub?.subtotal ?? order.subtotal,
      tax: sub?.tax ?? order.tax,
      total: sub?.total ?? order.total,
      status: 'paid',
      paidAt: at,
    },
    transaction,
  })

async function checkoutPaid(order: AgentOrder, event: GatewayEvent, transaction: Transaction): Promise<string> {
  if (order.status === 'paid') return 'ya estaba pagada'
  if (order.status !== 'pending') {
    // Pagó después de vencer o cancelar: no se activa solo, BVA lo revisa.
    await order.update({ status: 'review', reviewReason: `Pago recibido con la compra en estado ${order.status}`, openKey: null }, { transaction })
    return 'en revisión'
  }
  const now = event.occurredAt
  await order.update({ status: 'paid', paidAt: now, openKey: null }, { transaction })
  // El cliente de la pasarela que pagó: ahí queda la tarjeta para los cobros siguientes.
  if (event.customerRef) {
    const [customer] = await PaymentCustomer.findOrCreate({
      where: { tenantId: order.tenantId, provider: order.provider, mode: order.mode },
      defaults: { tenantId: order.tenantId, provider: order.provider, mode: order.mode, providerRef: event.customerRef },
      transaction,
    })
    if (customer.providerRef !== event.customerRef) await customer.update({ providerRef: event.customerRef }, { transaction })
  }
  if (order.kind === 'extra_runs') {
    await addExtraRuns(order.tenantId, order.agentCodes[0], order.extraRuns, transaction, now)
    await recordPayment(order, null, event.paymentRef ?? event.id, now, transaction)
    return 'ejecuciones extra sumadas'
  }
  const sub = await AgentSubscription.create(
    {
      tenantId: order.tenantId,
      orderId: order.id,
      kind: order.kind,
      productCode: order.productCode,
      agentCodes: order.agentCodes,
      subtotal: order.subtotal,
      taxRate: order.taxRate,
      tax: order.tax,
      total: order.total,
      provider: order.provider,
      mode: order.mode,
      // Sin id de la pasarela (ONVO cobra el primer mes como pago único) queda provisional hasta
      // que `linkPendingRecurring` cree el cobro recurrente.
      providerRef: event.subscriptionRef ?? pendingRecurringRef(order.providerRef ?? String(order.id)),
      status: 'active',
      currentPeriodStart: now,
      currentPeriodEnd: addMonth(now),
      lastEventAt: now,
    },
    { transaction },
  )
  await activateSubscription(sub, transaction, now)
  await recordPayment(order, sub, event.paymentRef ?? event.id, now, transaction)
  return 'activada'
}

async function onSubscriptionEvent(sub: AgentSubscription, event: GatewayEvent, transaction: Transaction): Promise<string> {
  if (sub.lastEventAt && event.occurredAt < sub.lastEventAt) return 'aviso más viejo que el último aplicado'
  const now = event.occurredAt
  switch (event.type) {
    case 'renewal.paid': {
      if (sub.status === 'cancelled') return 'suscripción cancelada'
      const start = sub.currentPeriodEnd
      const end = addMonth(start)
      await sub.update({ currentPeriodStart: start, currentPeriodEnd: end, lastEventAt: now }, { transaction })
      if (sub.status !== 'active') await resumeSubscription(sub, transaction)
      for (const code of sub.agentCodes) {
        await setQuota(sub.tenantId, code, { includedRuns: await monthlyRuns(code, transaction), periodStart: start, periodEnd: end }, transaction)
      }
      const order = (await AgentOrder.findByPk(sub.orderId, { transaction }))!
      await recordPayment(order, sub, event.paymentRef ?? event.id, now, transaction)
      return 'renovada'
    }
    case 'renewal.failed':
      if (sub.status !== 'active') return `sin cambio (${sub.status})`
      await sub.update({ status: 'grace', graceUntil: new Date(now.getTime() + config.payments.graceDays * 86_400_000), lastEventAt: now }, { transaction })
      return 'en gracia'
    case 'subscription.cancelled':
      if (sub.status === 'cancelled') return 'ya cancelada'
      await closeSubscription(sub, transaction, now)
      await sub.update({ lastEventAt: now }, { transaction })
      return 'cancelada por la pasarela'
    case 'subscription.ending':
      // El periodo ya está pagado: el agente sigue hasta el final y el barrido la cierra ahí.
      if (sub.status === 'cancelled' || sub.cancelAtPeriodEnd) return 'ya no renovaba'
      await sub.update({ cancelAtPeriodEnd: true, lastEventAt: now }, { transaction })
      return 'no renovará (cancelada en la pasarela)'
    default:
      return 'tipo no aplicable a una suscripción'
  }
}

async function onPaymentReversal(event: GatewayEvent, provider: GatewayName, transaction: Transaction): Promise<string> {
  const payment = event.paymentRef ? await AgentPayment.findOne({ where: { provider, providerPaymentRef: event.paymentRef }, transaction }) : null
  if (!payment) return 'cobro desconocido'
  const refunded = event.type === 'payment.refunded'
  await payment.update({ status: refunded ? 'refunded' : 'disputed' }, { transaction })
  if (payment.subscriptionId) {
    const sub = await AgentSubscription.findByPk(payment.subscriptionId, { transaction })
    if (sub && sub.status !== 'cancelled') await pauseSubscription(sub, refunded ? 'refund' : 'dispute', transaction, event.occurredAt)
  } else {
    await AgentOrder.update({ status: 'review', reviewReason: refunded ? 'Ejecuciones extra reembolsadas' : 'Disputa de ejecuciones extra' }, { where: { id: payment.orderId }, transaction })
  }
  return refunded ? 'reembolsado' : 'en disputa'
}

/**
 * Aplica un aviso de la pasarela una sola vez (el id del aviso es único por proveedor). Todo pasa
 * en una transacción: o se registra el aviso y su efecto, o nada.
 */
export async function processGatewayEvent(event: GatewayEvent, provider: GatewayName): Promise<EventResult> {
  try {
    return await applyGatewayEvent(event, provider)
  } catch (error) {
    // El mismo aviso llegó dos veces a la vez: el segundo choca con el id único y se deshace entero.
    if (error instanceof UniqueConstraintError) return 'ignored'
    throw error
  }
}

function applyGatewayEvent(event: GatewayEvent, provider: GatewayName): Promise<EventResult> {
  const sequelize = AgentOrder.sequelize!
  return sequelize.transaction(async (transaction) => {
    if (await PaymentEvent.findOne({ where: { provider, eventId: event.id }, transaction })) return 'ignored'
    let order: AgentOrder | null = null
    let detail: string
    let result: EventResult = 'processed'
    if (event.type === 'checkout.paid' || event.type === 'checkout.failed') {
      order = event.orderRef ? await AgentOrder.findOne({ where: { provider, providerRef: event.orderRef }, transaction, lock: transaction.LOCK.UPDATE }) : null
      if (!order) {
        result = 'rejected'
        detail = 'compra desconocida'
      } else if (order.mode !== event.mode) {
        result = 'rejected'
        detail = `modo ${event.mode} distinto al de la compra`
      } else if (event.type === 'checkout.paid') {
        detail = await checkoutPaid(order, event, transaction)
      } else if (order.status === 'pending') {
        await order.update({ status: 'failed', openKey: null }, { transaction })
        detail = 'pago rechazado'
      } else {
        result = 'ignored'
        detail = `compra en estado ${order.status}`
      }
    } else if (event.type === 'payment.refunded' || event.type === 'payment.disputed') {
      detail = await onPaymentReversal(event, provider, transaction)
    } else {
      const sub = event.subscriptionRef
        ? await AgentSubscription.findOne({ where: { provider, providerRef: event.subscriptionRef }, transaction, lock: transaction.LOCK.UPDATE })
        : null
      if (!sub) {
        result = 'rejected'
        detail = 'suscripción desconocida'
      } else {
        detail = await onSubscriptionEvent(sub, event, transaction)
      }
    }
    await PaymentEvent.create({ provider, eventId: event.id, type: event.type, mode: event.mode, result, detail: detail.slice(0, 300), orderId: order?.id ?? null }, { transaction })
    if (result === 'rejected') logger.warn('aviso de pago rechazado', { provider, type: event.type, detail })
    return result
  })
}

/* ───────────── Barrido periódico ───────────── */

/**
 * Cada hora: vence compras abandonadas, pausa las suscripciones cuya gracia terminó, cierra las
 * canceladas al llegar al fin del periodo y, con la pasarela simulada, renueva las vigentes.
 */
export async function runBillingSweep(now = new Date()): Promise<{ expired: number; paused: number; closed: number; renewed: number; linked: number }> {
  const sequelize = AgentOrder.sequelize!
  const [expired] = await AgentOrder.update({ status: 'expired', openKey: null }, { where: { status: 'pending', expiresAt: { [Op.lte]: now } } })

  let paused = 0
  for (const sub of await AgentSubscription.findAll({ where: { status: 'grace', graceUntil: { [Op.lte]: now } } })) {
    await sequelize.transaction((t) => pauseSubscription(sub, 'payment', t, now))
    paused++
  }

  let closed = 0
  const ending = await AgentSubscription.findAll({ where: { cancelAtPeriodEnd: true, status: { [Op.ne]: 'cancelled' }, currentPeriodEnd: { [Op.lte]: now } } })
  for (const sub of ending) {
    // El cliente pagó hasta el fin del periodo: la licencia termina justo ahí.
    await sequelize.transaction((t) => closeSubscription(sub, t, sub.currentPeriodEnd))
    closed++
  }

  let renewed = 0
  const due = await AgentSubscription.findAll({
    where: { provider: 'simulated', status: 'active', cancelAtPeriodEnd: false, currentPeriodEnd: { [Op.lte]: now } },
  })
  for (const sub of due) {
    const event: GatewayEvent = {
      id: `sim_renew_${sub.id}_${sub.currentPeriodEnd.toISOString()}`,
      type: 'renewal.paid',
      mode: 'test',
      subscriptionRef: sub.providerRef,
      paymentRef: `sim_pay_${sub.id}_${sub.currentPeriodEnd.toISOString()}`,
      occurredAt: now,
    }
    if ((await processGatewayEvent(event, 'simulated')) === 'processed') renewed++
  }
  return { expired, paused, closed, renewed, linked: await linkPendingRecurring(now) }
}

/* ───────────── Cobro recurrente después del primer pago (ONVO) ───────────── */

/**
 * Crea en la pasarela el cobro recurrente de las suscripciones que se pagaron con un pago único
 * (primer mes) y aún no lo tienen. Corre al llegar el aviso de pago y en cada barrido, así un fallo
 * de la pasarela se reintenta solo. No toca las que se cancelan al fin del periodo: no renuevan.
 * Devuelve cuántas enlazó.
 */
export async function linkPendingRecurring(now = new Date()): Promise<number> {
  const gateway = paymentGateway()
  if (!gateway?.startRecurring) return 0
  const pending = await AgentSubscription.findAll({
    where: { provider: gateway.name, mode: gateway.mode, status: { [Op.in]: ['active', 'grace'] }, cancelAtPeriodEnd: false, currentPeriodEnd: { [Op.gt]: now } },
  })
  let linked = 0
  for (const sub of pending.filter((s) => isPendingRecurring(s.providerRef))) {
    try {
      const ref = await gateway.startRecurring(sub)
      await sub.update({ providerRef: ref })
      linked++
    } catch (error) {
      // Se reintenta en el próximo barrido; mientras tanto el agente sigue activo (el mes está pagado).
      logger.error('no se pudo crear el cobro recurrente en la pasarela', { provider: gateway.name, subscriptionId: String(sub.id), error })
    }
  }
  return linked
}
