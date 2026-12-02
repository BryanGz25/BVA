import type { RequestHandler } from 'express'
import { Op } from 'sequelize'
import { Subscription } from '../models/Subscription.js'
import { todayIn } from '../utils/tenantData.js'
import { HttpError } from '../utils/httpError.js'

/** El periodo incluye el día final, según la fecha de Costa Rica. */
export const requireActiveSubscription: RequestHandler = async (req, _res, next) => {
  if (req.user?.kind !== 'user' || !req.user.tenantId)
    return next(new HttpError(403, 'No tiene permiso para esta acción'))
  const today = todayIn('America/Costa_Rica')
  const subscription = await Subscription.findOne({ where: {
    tenantId: req.user.tenantId,
    status: { [Op.in]: ['active', 'trialing'] },
    currentPeriodStart: { [Op.lte]: today },
    currentPeriodEnd: { [Op.gte]: today },
  } })
  return subscription ? next() : next(new HttpError(402, 'Su empresa necesita una suscripción vigente. Revise su plan.', { code: 'subscription_inactive' }))
}

