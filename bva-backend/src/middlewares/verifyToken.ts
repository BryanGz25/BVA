import type { RequestHandler, Response } from 'express'
import { config } from '../config/env.js'
import { SuperAdmin } from '../models/SuperAdmin.js'
import { Tenant } from '../models/Tenant.js'
import { User } from '../models/User.js'
import { Session } from '../models/security.js'
import { clearSessionCookie, parseCookies } from '../utils/cookies.js'
import { HttpError } from '../utils/httpError.js'
import { verifySessionToken } from '../utils/jwt.js'
import { issueCookie } from '../utils/session.js'
import type { AuthUser } from '../types/express.js'

const unauthorized = (res: Response, message = 'La sesión no es válida o expiró') => {
  clearSessionCookie(res)
  return new HttpError(401, message)
}

/** Cuenta dueña de la sesión, si sigue activa (y su empresa también). */
async function loadAccount(session: Session): Promise<Pick<AuthUser, 'role' | 'label' | 'adminRole'> | null> {
  if (session.kind === 'super_admin') {
    const admin = await SuperAdmin.findByPk(session.subjectId)
    return admin && admin.status === 'active' ? { role: 'super_admin', label: admin.email, adminRole: admin.adminRole ?? 'owner' } : null
  }
  if (session.tenantId == null) return null
  const user = await User.findOne({ where: { id: session.subjectId, tenantId: session.tenantId } })
  if (!user || user.status !== 'active') return null
  const tenant = await Tenant.findByPk(session.tenantId)
  return tenant && (tenant.status === 'trial' || tenant.status === 'active')
    ? { role: user.role, label: user.email }
    : null
}

/**
 * Exige una sesión vigente. Lee el JWT de la cookie HttpOnly, comprueba su firma y que la sesión
 * exista en el servidor sin vencer por inactividad (máximo 5 minutos) ni por su vida máxima.
 * Si todo está bien deja `req.user` y renueva la cookie (caduca a la vez que la inactividad).
 * Cualquier fallo, incluso un error interno, deniega el acceso.
 */
export const verifyToken: RequestHandler = async (req, res, next) => {
  const token = parseCookies(req.headers.cookie)[config.session.cookieName]
  if (!token) return next(new HttpError(401, 'Inicie sesión para continuar'))

  let claims
  try {
    claims = verifySessionToken(token, config.jwt)
  } catch {
    return next(unauthorized(res))
  }

  const session = await Session.touch(claims.sid)
  if (!session || session.kind !== claims.kind || String(session.subjectId) !== claims.sub) {
    return next(unauthorized(res))
  }
  const account = await loadAccount(session)
  if (!account) {
    await Session.revoke(session.id, 'account_inactive')
    return next(unauthorized(res))
  }

  req.user = {
    id: String(session.subjectId),
    kind: session.kind,
    tenantId: session.tenantId == null ? null : String(session.tenantId),
    sessionId: session.id,
    ...account,
  }
  issueCookie(res, session, { kind: session.kind, id: session.subjectId, tenantId: session.tenantId ?? null, role: account.role })
  return next()
}
