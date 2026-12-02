import type { RequestHandler } from 'express'
import { Op } from 'sequelize'
import { Subscription } from '../models/Subscription.js'
import { todayIn } from '../utils/tenantData.js'
import { HttpError } from '../utils/httpError.js'

/**
 * Días que la empresa sigue trabajando después del fin de su periodo. Los pagos se registran a
 * mano en /admin: sin gracia, quien ya pagó quedaría bloqueado hasta que BVA lo anote. Igual que
 * los 5 días de gracia de los agentes.
 */
export const SUBSCRIPTION_GRACE_DAYS = 5

/** Resta días a una fecha `AAAA-MM-DD` (sin depender de la zona horaria del servidor). */
export function daysBefore(day: string, days: number): string {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d - days)).toISOString().slice(0, 10)
}

/**
 * Exige una suscripción vigente: activa, en prueba o con pago pendiente, cuyo periodo ya empezó y
 * terminó hace como máximo SUBSCRIPTION_GRACE_DAYS días (fecha de Costa Rica, día final incluido).
 */
export const requireActiveSubscription: RequestHandler = async (req, _res, next) => {
  if (req.user?.kind !== 'user' || !req.user.tenantId)
    return next(new HttpError(403, 'No tiene permiso para esta acción'))
  const today = todayIn('America/Costa_Rica')
  const subscription = await Subscription.findOne({ where: {
    tenantId: req.user.tenantId,
    status: { [Op.in]: ['active', 'trialing', 'past_due'] },
    currentPeriodStart: { [Op.lte]: today },
    currentPeriodEnd: { [Op.gte]: daysBefore(today, SUBSCRIPTION_GRACE_DAYS) },
  } })
  return subscription ? next() : next(new HttpError(402, 'Su empresa necesita una suscripción vigente. Revise su plan.', { code: 'subscription_inactive' }))
}
