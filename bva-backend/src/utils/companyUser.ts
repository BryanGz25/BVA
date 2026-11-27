import type { Request } from 'express'
import { HttpError } from './httpError.js'
import type { AuthUser } from '../types/express.js'

/** Usuario de una empresa con sesión: siempre tiene `tenantId`. */
export type CompanyUser = AuthUser & { kind: 'user'; tenantId: string }

/** Devuelve el usuario de empresa de la petición o responde 401. El super administrador no pasa. */
export function companyUser(req: Request): CompanyUser {
  const user = req.user
  if (user?.kind !== 'user' || !user.tenantId) throw new HttpError(401, 'Inicie sesión para continuar')
  return user as CompanyUser
}
