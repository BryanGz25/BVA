/**
 * Pago del plan de la plataforma con PayPal desde el panel de la empresa. Se cobra en dólares al tipo
 * de cambio de referencia y, al confirmarse la captura, el pago queda registrado (en colones, como
 * los que BVA anota a mano) y el plan pasa al siguiente periodo. Ver docs/pagos.md.
 */
import { Op, UniqueConstraintError } from 'sequelize'
import { config } from '../config/env.js'
import { PaymentEvent, Subscription, SubscriptionPayment } from '../models/index.js'
import type { GatewayMode } from '../models/agentCommerce.js'
import type { Id } from '../models/shared.js'
import { HttpError } from '../utils/httpError.js'
import { logger } from '../utils/logger.js'
import { todayIn } from '../utils/tenantData.js'
import { addCycle, renewSubscription } from './billingService.js'
import {
  captureIfApproved, capturesOf, createPaypalOrder, customIdOf, paypalRequest, toUsd,
  type PaypalCapture, type PaypalOrder, type PaypalRequest,
} from './paypal.js'

const TIMEZONE = 'America/Costa_Rica'
/** Desde cuántos días antes del fin del periodo se puede pagar el siguiente (y después, si venció). */
export const PLAN_PAY_AHEAD_DAYS = 7

function paypal(): { request: PaypalRequest; mode: GatewayMode } | null {
  const settings = config.payments.paypal
  return settings ? { request: paypalRequest(settings), mode: settings.mode } : null
}

const addDays = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10)

/** `plan:<id de la suscripción>:<fin del periodo que paga>` viaja en la orden de PayPal. */
const planRef = (plan: Subscription) => `plan:${plan.id}:${plan.currentPeriodEnd}`
export function parsePlanRef(customId: string | undefined): { subscriptionId: string; periodEnd: string } | null {
  const match = /^plan:(\d{1,19}):(\d{4}-\d{2}-\d{2})$/.exec(customId ?? '')
  return match ? { subscriptionId: match[1]!, periodEnd: match[2]! } : null
}

const currentPlan = (tenantId: Id) =>
  Subscription.findOne({ where: { tenantId, status: { [Op.ne]: 'cancelled' } }, order: [['currentPeriodEnd', 'DESC'], ['id', 'DESC']] })

const isPayable = (plan: Subscription, now: Date) => plan.currentPeriodEnd <= addDays(todayIn(TIMEZONE, now), PLAN_PAY_AHEAD_DAYS)

/** Lo que el panel muestra para pagar el plan con PayPal. null = PayPal apagado o sin plan. */
export async function planPaypalOffer(tenantId: Id, now = new Date()) {
  if (!paypal()) return null
  const plan = await currentPlan(tenantId)
  if (!plan) return null
  return {
    amount: toUsd(plan.price),
    currency: 'USD',
    crcPerUsd: config.payments.crcPerUsd,
    periodEnd: plan.currentPeriodEnd,
    payable: isPayable(plan, now),
    /** Desde qué día se puede pagar, si todavía no toca. */
    opensOn: addDays(plan.currentPeriodEnd, -PLAN_PAY_AHEAD_DAYS),
  }
}

/** Crea la orden de PayPal por el siguiente periodo del plan y devuelve adónde mandar al cliente. */
export async function createPlanCheckout(tenantId: Id, returnUrl: string, now = new Date()) {
  const client = paypal()
  if (!client) throw new HttpError(503, 'El pago con PayPal no está disponible. Escríbanos y le ayudamos.', { code: 'gateway_disabled' })
  const plan = await currentPlan(tenantId)
  if (!plan) throw new HttpError(404, 'Su empresa no tiene un plan por pagar')
  if (!isPayable(plan, now)) {
    throw new HttpError(409, `Su plan está pagado hasta el ${plan.currentPeriodEnd}. Podrá pagar el siguiente periodo desde el ${addDays(plan.currentPeriodEnd, -PLAN_PAY_AHEAD_DAYS)}.`, { code: 'not_due' })
  }
  const amount = toUsd(plan.price)
  const order = await createPaypalOrder(client.request, {
    customId: planRef(plan),
    description: `BVA · Plan ${plan.plan} hasta el ${addCycle(plan.currentPeriodEnd, plan.billingCycle)}`,
    amount,
    returnUrl,
    cancelUrl: returnUrl,
    // El mismo periodo y monto devuelven la misma orden: un doble clic no crea dos cobros.
    requestId: `bva-plan-${plan.id}-${plan.currentPeriodEnd}-${amount}`,
  })
  return { checkoutUrl: order.url, amount, currency: 'USD' }
}

export type PlanCaptureResult = 'processed' | 'ignored' | 'rejected'

/**
 * Aplica una captura del plan una sola vez (el id de la captura es único). Si el periodo que pagó
 * sigue siendo el vigente, registra el pago y renueva; si no (pagó dos veces o BVA cambió el plan),
 * queda «por confirmar» para que BVA lo revise.
 */
export async function applyPlanCapture(capture: PaypalCapture, mode: GatewayMode): Promise<PlanCaptureResult> {
  const ref = parsePlanRef(capture.custom_id)
  if (!ref || capture.status !== 'COMPLETED') return 'ignored'
  const eventId = `capture_${capture.id}`
  try {
    return await Subscription.sequelize!.transaction(async (transaction) => {
      if (await PaymentEvent.findOne({ where: { provider: 'paypal', eventId }, transaction })) return 'ignored'
      const plan = await Subscription.findByPk(ref.subscriptionId, { transaction, lock: transaction.LOCK.UPDATE })
      let result: PlanCaptureResult = 'processed'
      let detail: string
      if (!plan) {
        result = 'rejected'
        detail = 'plan desconocido'
      } else {
        const onTime = plan.status !== 'cancelled' && plan.currentPeriodEnd === ref.periodEnd
        await SubscriptionPayment.create(
          {
            tenantId: plan.tenantId,
            subscriptionId: plan.id,
            amount: plan.price,
            currency: plan.currency,
            method: 'paypal',
            status: onTime ? 'paid' : 'pending',
            paidOn: todayIn(TIMEZONE),
            reference: capture.id,
            recordedBy: null,
          },
          { transaction },
        )
        if (onTime) await renewSubscription(plan, transaction)
        detail = onTime
          ? `plan renovado (US$ ${capture.amount?.value ?? '?'})`
          : 'pago con PayPal de un periodo que ya no es el vigente: queda por confirmar'
      }
      await PaymentEvent.create({ provider: 'paypal', eventId, type: 'plan.paid', mode, result, detail, orderId: null }, { transaction })
      if (result !== 'processed') logger.warn('pago del plan con PayPal sin aplicar', { captureId: capture.id, detail })
      return result
    })
  } catch (error) {
    // La misma captura llegó a la vez por el aviso y por el regreso del cliente.
    if (error instanceof UniqueConstraintError) return 'ignored'
    throw error
  }
}

/**
 * El cliente volvió de PayPal con la orden (`token`). Se comprueba que sea del plan de su empresa,
 * se captura si la aprobó y se aplica lo que responda PayPal.
 */
export async function confirmPlanPayment(tenantId: Id, orderId: string): Promise<'paid' | 'pending' | 'unpaid'> {
  const client = paypal()
  if (!client) throw new HttpError(503, 'El pago con PayPal no está disponible.', { code: 'gateway_disabled' })
  const found = await client.request<PaypalOrder>('GET', `/v2/checkout/orders/${encodeURIComponent(orderId)}`)
  const ref = parsePlanRef(customIdOf(found))
  if (!ref || !(await Subscription.findOne({ where: { id: ref.subscriptionId, tenantId }, attributes: ['id'] }))) {
    throw new HttpError(404, 'Pago no encontrado')
  }
  const order = found.status === 'APPROVED' ? await captureIfApproved(client.request, orderId) : found
  const captures = capturesOf(order).map((c) => ({ ...c, custom_id: c.custom_id ?? customIdOf(order) }))
  for (const capture of captures) await applyPlanCapture(capture, client.mode)
  const paid = await SubscriptionPayment.findOne({ where: { reference: { [Op.in]: captures.map((c) => c.id) }, method: 'paypal' } })
  return paid ? (paid.status === 'paid' ? 'paid' : 'pending') : 'unpaid'
}

/** Reembolso o disputa de un pago del plan con PayPal: queda rechazado y BVA decide qué hacer. */
export async function reversePlanPayment(paymentRef: string, eventId: string, type: string, mode: GatewayMode): Promise<boolean> {
  const payment = await SubscriptionPayment.findOne({ where: { method: 'paypal', reference: paymentRef } })
  if (!payment) return false
  try {
    await Subscription.sequelize!.transaction(async (transaction) => {
      await PaymentEvent.create({ provider: 'paypal', eventId, type, mode, result: 'processed', detail: 'pago del plan rechazado por reembolso o disputa', orderId: null }, { transaction })
      await payment.update({ status: 'rejected' }, { transaction })
    })
  } catch (error) {
    if (!(error instanceof UniqueConstraintError)) throw error
  }
  logger.warn('pago del plan con PayPal reembolsado o en disputa', { subscriptionId: String(payment.subscriptionId), type })
  return true
}
