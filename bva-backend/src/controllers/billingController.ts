import type { Request, Response } from 'express'
import { config } from '../config/env.js'
import { AuditLog } from '../models/index.js'
import { validated } from '../middlewares/validateRequest.js'
import { confirmPlanPayment, createPlanCheckout, planPaypalOffer } from '../services/planPayments.js'
import { auditContext } from '../utils/audit.js'
import type { confirmPlanSchema } from '../validators/planPayments.js'
import { SubscriptionPayment } from '../models/billing.js'
import { Subscription } from '../models/Subscription.js'
import { paymentView, subscriptionView } from '../services/billingService.js'
import { companyStatement } from '../services/billingStatement.js'
import { tenantActor } from '../utils/tenantData.js'

async function companyBilling(tenantId: string) {
  const rows = await Subscription.findAll({ where: { tenantId }, order: [['currentPeriodStart', 'DESC'], ['id', 'DESC']], limit: 24 })
  const items = rows.map(subscriptionView)
  return { current: items.find((s) => s.status !== 'cancelled') ?? items[0] ?? null, history: items }
}

/**
 * GET /api/billing/subscription — plan y facturación de la empresa (RF-20), solo lectura y solo el dueño.
 * La referencia de la pasarela de pago no sale de la API.
 */
export async function mySubscription(req: Request, res: Response): Promise<void> {
  res.json(await companyBilling(tenantActor(req).tenantId))
}

/** GET /api/subscriptions — dueño o administrador: su plan y sus pagos (solo lectura). */
export async function mySubscriptions(req: Request, res: Response): Promise<void> {
  const { tenantId } = tenantActor(req)
  const [billing, payments] = await Promise.all([
    companyBilling(tenantId),
    SubscriptionPayment.findAll({ where: { tenantId }, order: [['paidOn', 'DESC'], ['id', 'DESC']], limit: 60 }),
  ])
  res.json({ ...billing, payments: payments.map(paymentView) })
}

/**
 * GET /api/billing/statement — dueño o administrador: estado de cuenta con el plan y los agentes,
 * lo que se paga al mes, el próximo cobro, los pagos de ambos y si la cuenta está al día.
 */
export async function myStatement(req: Request, res: Response): Promise<void> {
  const { tenantId } = tenantActor(req)
  const [statement, paypal] = await Promise.all([companyStatement(tenantId), planPaypalOffer(tenantId)])
  res.json({ ...statement, paypal })
}

/** Adónde vuelve el cliente después de pagar el plan: la pestaña Plan de su panel. */
const planReturnUrl = () => `${config.corsOrigins[0]}/panel?tab=plan`

/**
 * POST /api/billing/plan/paypal — dueño o administrador: crea el pago del siguiente periodo del plan
 * en PayPal (en dólares) y devuelve el enlace. Se puede aunque la cuenta esté vencida: es para pagar.
 */
export async function postPlanPaypal(req: Request, res: Response): Promise<void> {
  const { tenantId } = tenantActor(req)
  const checkout = await createPlanCheckout(tenantId, planReturnUrl())
  await AuditLog.record(auditContext(req), { action: 'subscription.paypal.checkout', tenantId, entityType: 'subscription', metadata: { amount: checkout.amount, currency: checkout.currency } })
  res.status(201).json(checkout)
}

/**
 * POST /api/billing/plan/paypal/confirm { orderId } — el cliente volvió de PayPal. El servidor le
 * pregunta a PayPal por esa orden y, si está pagada, registra el pago y renueva el plan.
 */
export async function postPlanPaypalConfirm(req: Request, res: Response): Promise<void> {
  const { tenantId } = tenantActor(req)
  const { orderId } = validated<typeof confirmPlanSchema>(res)
  const status = await confirmPlanPayment(tenantId, orderId)
  await AuditLog.record(auditContext(req), { action: 'subscription.paypal.confirm', tenantId, entityType: 'subscription', metadata: { status } })
  res.json({ status })
}
