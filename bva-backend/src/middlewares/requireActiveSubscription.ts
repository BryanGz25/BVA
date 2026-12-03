import type { RequestHandler } from 'express'
import { Op } from 'sequelize'
import { Subscription } from '../models/Subscription.js'
import { AgentSubscription } from '../models/agentCommerce.js'
import type { Id } from '../models/shared.js'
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

/**
 * Situación de pago de una empresa (fecha de Costa Rica):
 * - `al_dia`: suscripción activa o en prueba con el periodo vigente, y ningún agente con pago pendiente.
 * - `gracia`: debe algo (periodo vencido, pago pendiente o un agente en gracia) pero sigue dentro de
 *   los SUBSCRIPTION_GRACE_DAYS días: trabaja normal, aunque no puede contratar nada nuevo.
 * - `vencida`: pasaron los días de gracia sin pagar: se apagan el panel y la página.
 * - `sin_plan`: nunca ha tenido suscripción (p. ej. recién creada desde /admin, sin plan asignado):
 *   no debe nada, así que no se le bloquea ni se le apaga la página por pagos.
 */
export type PaymentStanding = 'al_dia' | 'gracia' | 'vencida' | 'sin_plan'

export async function paymentStanding(tenantId: Id): Promise<PaymentStanding> {
  const today = todayIn('America/Costa_Rica')
  const subscription = await Subscription.findOne({
    where: {
      tenantId,
      status: { [Op.in]: ['active', 'trialing', 'past_due'] },
      currentPeriodStart: { [Op.lte]: today },
      currentPeriodEnd: { [Op.gte]: daysBefore(today, SUBSCRIPTION_GRACE_DAYS) },
    },
    order: [['currentPeriodEnd', 'DESC']],
  })
  if (!subscription) return (await Subscription.count({ where: { tenantId } })) > 0 ? 'vencida' : 'sin_plan'
  if (subscription.status === 'past_due' || subscription.currentPeriodEnd < today) return 'gracia'
  const agentInGrace = await AgentSubscription.count({ where: { tenantId, status: 'grace' } })
  return agentInGrace > 0 ? 'gracia' : 'al_dia'
}

/** Para contratar algo nuevo (agentes, pruebas) hay que estar al día: en gracia no se puede. */
export async function assertPaidUp(tenantId: Id): Promise<void> {
  const standing = await paymentStanding(tenantId)
  if (standing === 'al_dia' || standing === 'sin_plan') return
  throw new HttpError(402, 'Tiene un pago pendiente. Puede seguir usando su panel durante los días de gracia, pero no puede contratar servicios nuevos hasta ponerse al día.', { code: 'payment_pending' })
}
