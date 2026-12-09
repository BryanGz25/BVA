import type { Request, Response } from 'express'
import { config } from '../config/env.js'
import { User } from '../models/index.js'
import { TenantModule } from '../models/platform.js'
import { Session } from '../models/security.js'
import { AuditLog } from '../models/security.js'
import { auditContext } from '../utils/audit.js'
import { clearSessionCookie } from '../utils/cookies.js'
import { HttpError } from '../utils/httpError.js'
import { loginByEmail } from '../services/loginAccounts.js'
import { rehashIfWeak } from '../utils/password.js'
import { validated } from '../middlewares/validateRequest.js'
import type { loginSchema } from '../validators/auth.js'

/**
 * POST /api/auth/login  { email, password, tenantSlug? }
 * Basta el correo y la contraseña: sirve para el equipo de un negocio y para el de BVA.
 * Entrega la sesión en una cookie HttpOnly (no en el cuerpo) y responde { kind, user | admin, session }.
 * Si el correo tiene cuenta con esa contraseña en varios negocios, no abre sesión: responde
 * { kind: 'choose', tenants } y la web reenvía el ingreso con el `tenantSlug` elegido.
 * Cualquier fallo devuelve el mismo mensaje; los intentos fallidos suman al bloqueo.
 */
export async function login(req: Request, res: Response): Promise<void> {
  const { tenantSlug, email, password, code } = validated<typeof loginSchema>(res)

  const result = await loginByEmail(req, res, { email, password, tenantSlug, code })
  if (result.kind === 'choose') {
    res.json({ kind: 'choose', tenants: result.tenants })
    return
  }
  const { record } = result
  record.lastLoginAt = new Date()
  const renewed = await rehashIfWeak(record.passwordHash, password)
  if (renewed) record.passwordHash = renewed
  await record.save()
  const session = { idleMinutes: config.session.idleMs / 60_000 }
  if (result.kind === 'super_admin') res.json({ kind: 'super_admin', admin: result.record.toPublic(), session })
  else res.json({ kind: 'user', user: result.record.toPublic(), session })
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
