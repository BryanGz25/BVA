import type { RequestHandler } from 'express'
import { HttpError } from '../utils/httpError.js'

/**
 * Permite el paso solo a los roles indicados. Va siempre después de verifyToken.
 * Ejemplo: requireRole('owner', 'admin')
 */
export const requireRole =
  (...roles: string[]): RequestHandler =>
  (req, _res, next) =>
    req.user && roles.includes(req.user.role)
      ? next()
      : next(new HttpError(403, 'No tienes permiso para esta acción'))
