import type { Request, Response } from 'express'
import { Subscription } from '../models/Subscription.js'
import { decimal, tenantActor } from '../utils/tenantData.js'

/**
 * GET /api/billing/subscription — plan y facturación de la empresa (RF-20), solo lectura y solo el dueño.
 * La referencia de la pasarela de pago no sale de la API.
 */
export async function mySubscription(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const rows = await Subscription.findAll({ where: { tenantId: actor.tenantId }, order: [['currentPeriodStart', 'DESC'], ['id', 'DESC']], limit: 24 })
  const items = rows.map((s) => ({
    id: s.id,
    plan: s.plan,
    status: s.status,
    billingCycle: s.billingCycle,
    price: decimal(s.price),
    currency: s.currency,
    currentPeriodStart: s.currentPeriodStart,
    currentPeriodEnd: s.currentPeriodEnd,
    cancelledAt: s.cancelledAt ?? null,
  }))
  res.json({ current: items.find((s) => s.status !== 'cancelled') ?? items[0] ?? null, history: items })
}
