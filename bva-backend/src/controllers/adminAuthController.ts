import type { Request, Response } from 'express'
import { config } from '../config/env.js'
import { SuperAdmin } from '../models/SuperAdmin.js'
import { AuditLog, Session } from '../models/security.js'
import { auditContext } from '../utils/audit.js'
import { clearSessionCookie } from '../utils/cookies.js'
import { HttpError } from '../utils/httpError.js'
import { verifyCredentials } from '../utils/loginFlow.js'
import { rehashIfWeak } from '../utils/password.js'
import { validated } from '../middlewares/validateRequest.js'
import { beginAdminLogin, completeAdminChallenge, regenerateRecoveryCodes, startAdminSetup, confirmAdminSetup } from '../services/adminMfa.js'
import type { adminLoginSchema, mfaCodeSchema, recoveryRegenerationSchema } from '../validators/auth.js'

/**
 * POST /api/admin/auth/login  { email, password } — primer paso del ingreso del super administrador.
 * La contraseña correcta NO abre sesión: responde { kind: 'mfa' } (pide el código de la app) o
 * { kind: 'mfa_setup' } (si nunca configuró el segundo factor). La sesión llega en el paso siguiente.
 */
export async function adminLogin(req: Request, res: Response): Promise<void> {
  const { email, password } = validated<typeof adminLoginSchema>(res)
  const admin = await SuperAdmin.findForLogin(email)
  await verifyCredentials(req, {
    kind: 'super_admin',
    tenantId: null,
    identifier: email.trim().toLowerCase(),
    password,
    account: admin ? { id: admin.id, passwordHash: admin.passwordHash, active: admin.status === 'active', role: 'super_admin', label: admin.email } : null,
  })
  if (!admin) throw new HttpError(401, 'No fue posible iniciar sesión') // inalcanzable: verifyCredentials ya lanzó

  const renewed = await rehashIfWeak(admin.passwordHash, password)
  if (renewed) {
    admin.passwordHash = renewed
    await admin.save()
  }
  res.json(await beginAdminLogin(req, res, admin))
}

/** POST /api/admin/auth/mfa  { code } — segundo paso: código de la app o de recuperación. Abre la sesión. */
export async function adminMfaVerify(req: Request, res: Response): Promise<void> {
  const { code } = validated<typeof mfaCodeSchema>(res)
  const { admin } = await completeAdminChallenge(req, res, code)
  res.json({ admin: admin.toPublic(), session: { idleMinutes: config.session.idleMs / 60_000 } })
}

/** POST /api/admin/auth/mfa/setup — primera vez: genera el secreto para la app autenticadora. */
export async function adminMfaSetup(req: Request, res: Response): Promise<void> {
  res.json(await startAdminSetup(req))
}

/** POST /api/admin/auth/mfa/confirm  { code } — confirma la app, entrega los códigos de recuperación (una vez) y abre sesión. */
export async function adminMfaConfirm(req: Request, res: Response): Promise<void> {
  const { code } = validated<typeof mfaCodeSchema>(res)
  const { admin, recoveryCodes } = await confirmAdminSetup(req, res, code)
  res.json({ admin: admin.toPublic(), session: { idleMinutes: config.session.idleMs / 60_000 }, recoveryCodes })
}

/** POST /api/admin/auth/mfa/recovery-codes  { password, code } — códigos nuevos (con sesión, contraseña y código de la app). */
export async function adminRecoveryCodes(req: Request, res: Response): Promise<void> {
  const { password, code } = validated<typeof recoveryRegenerationSchema>(res)
  const codes = await regenerateRecoveryCodes(req, req.user!.id, password, code)
  res.json({ recoveryCodes: codes })
}

/** POST /api/admin/auth/logout */
export async function adminLogout(req: Request, res: Response): Promise<void> {
  if (req.user) {
    await Session.revoke(req.user.sessionId, 'logout')
    await AuditLog.record(auditContext(req), { action: 'auth.logout' })
  }
  clearSessionCookie(res)
  res.status(204).end()
}

/** GET /api/admin/auth/me */
export async function adminMe(req: Request, res: Response): Promise<void> {
  const admin = req.user ? await SuperAdmin.findByPk(req.user.id) : null
  if (!admin) throw new HttpError(401, 'Inicie sesión para continuar')
  res.json({ admin: admin.toPublic() })
}
