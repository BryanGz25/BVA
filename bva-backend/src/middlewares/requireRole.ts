import type { RequestHandler } from 'express'
import { TenantModule } from '../models/platform.js'
import type { ModuleKey } from '../config/modules.js'
import { HttpError } from '../utils/httpError.js'

const forbidden = () => new HttpError(403, 'No tiene permiso para esta acción')

/**
 * Permite el paso solo a los roles de una empresa indicados. Va siempre después de verifyToken.
 * El super administrador no entra por aquí: tiene su propia área (/api/admin).
 * Ejemplo: requireRole('owner', 'admin')
 */
export const requireRole =
  (...roles: string[]): RequestHandler =>
  (req, _res, next) =>
    req.user?.kind === 'user' && roles.includes(req.user.role) ? next() : next(forbidden())

/** Solo el super administrador de BVA. */
export const requireSuperAdmin: RequestHandler = (req, _res, next) =>
  req.user?.kind === 'super_admin' ? next() : next(forbidden())

/** La empresa del usuario debe tener el módulo habilitado por el super administrador. */
export const requireModule =
  (key: ModuleKey): RequestHandler =>
  async (req, _res, next) => {
    if (req.user?.kind !== 'user' || !req.user.tenantId) return next(forbidden())
    const row = await TenantModule.findOne({ where: { tenantId: req.user.tenantId, moduleKey: key, enabled: true } })
    return row ? next() : next(new HttpError(403, 'Este módulo no está habilitado para su empresa'))
  }
