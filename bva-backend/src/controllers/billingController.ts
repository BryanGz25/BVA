import type { Request, Response } from 'express'
import { SubscriptionPayment } from '../models/billing.js'
import { Subscription } from '../models/Subscription.js'
import { paymentView, subscriptionView } from '../services/billingService.js'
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
