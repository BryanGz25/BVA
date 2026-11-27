import type { Request, Response } from 'express'
import { config } from '../config/env.js'
import { Tenant, User } from '../models/index.js'
import { TenantModule } from '../models/platform.js'
import { Session } from '../models/security.js'
import { AuditLog } from '../models/security.js'
import { auditContext } from '../utils/audit.js'
import { clearSessionCookie } from '../utils/cookies.js'
import { HttpError } from '../utils/httpError.js'
import { loginWithPassword } from '../utils/loginFlow.js'
import { rehashIfWeak } from '../utils/password.js'
import { bodyOf } from '../utils/validate.js'

const isText = (value: unknown, max: number): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= max

/**
 * POST /api/auth/login  { tenantSlug, email, password }
 * Entrega la sesión en una cookie HttpOnly (no en el cuerpo) y responde { user, session }.
 * Cualquier fallo devuelve el mismo mensaje; los intentos fallidos suman al bloqueo.
 */
export async function login(req: Request, res: Response): Promise<void> {
  const { tenantSlug, email, password } = bodyOf(req)
  if (!isText(tenantSlug, 63) || !isText(email, 254) || !isText(password, 200)) {
    throw new HttpError(400, 'Indique el negocio, el correo y la contraseña')
  }

  const tenant = await Tenant.findActiveBySlug(tenantSlug)
  const user = tenant ? await User.scope('withPassword').findOne({ where: { tenantId: tenant.id, email: email.trim().toLowerCase() } }) : null

  await loginWithPassword(req, res, {
    kind: 'user',
    tenantId: tenant?.id ?? null,
    identifier: email.trim().toLowerCase(),
    password,
    account: user
      ? { id: user.id, passwordHash: user.passwordHash, active: user.status === 'active', role: user.role, label: user.email }
      : null,
  })
  if (!user) throw new HttpError(401, 'No fue posible iniciar sesión') // inalcanzable: loginWithPassword ya lanzó

  user.lastLoginAt = new Date()
  const renewed = await rehashIfWeak(user.passwordHash, password)
  if (renewed) user.passwordHash = renewed
  await user.save()
  res.json({ user: user.toPublic(), session: { idleMinutes: config.session.idleMs / 60_000 } })
}

/** POST /api/auth/logout — cierra la sesión en el servidor y borra la cookie. */
export async function logout(req: Request, res: Response): Promise<void> {
  if (req.user) {
    await Session.revoke(req.user.sessionId, 'logout')
    await AuditLog.record(auditContext(req), { action: 'auth.logout', tenantId: req.user.tenantId })
  }
  clearSessionCookie(res)
  res.status(204).end()
}

/** GET /api/auth/me — datos del usuario de la sesión. */
export async function me(req: Request, res: Response): Promise<void> {
  if (req.user?.kind !== 'user' || !req.user.tenantId) throw new HttpError(401, 'Inicie sesión para continuar')
  const user = await User.findPublicById(req.user.tenantId, req.user.id)
  if (!user) throw new HttpError(404, 'Usuario no encontrado')
  res.json({ user })
}

/** GET /api/tenant/modules — módulos que el super administrador habilitó a la empresa del usuario. */
export async function myModules(req: Request, res: Response): Promise<void> {
  if (!req.user?.tenantId) throw new HttpError(403, 'No tiene permiso para esta acción')
  res.json({ modules: await TenantModule.enabledKeys(req.user.tenantId) })
}
