import type { Request, Response } from 'express'
import { config } from '../config/env.js'
import { SuperAdmin } from '../models/SuperAdmin.js'
import { AuditLog, Session } from '../models/security.js'
import { auditContext } from '../utils/audit.js'
import { clearSessionCookie } from '../utils/cookies.js'
import { HttpError } from '../utils/httpError.js'
import { loginWithPassword } from '../utils/loginFlow.js'
import { rehashIfWeak } from '../utils/password.js'
import { validated } from '../middlewares/validateRequest.js'
import { checkAdminSecondFactor } from '../services/adminTwoFactor.js'
import type { adminLoginSchema } from '../validators/auth.js'

/** POST /api/admin/auth/login  { email, password } — ingreso del super administrador. */
export async function adminLogin(req: Request, res: Response): Promise<void> {
  const { email, password, code } = validated<typeof adminLoginSchema>(res)

  const admin = await SuperAdmin.findForLogin(email)
  await loginWithPassword(req, res, {
    kind: 'super_admin',
    tenantId: null,
    identifier: email.trim().toLowerCase(),
    password,
    account: admin
      ? { id: admin.id, passwordHash: admin.passwordHash, active: admin.status === 'active', role: 'super_admin', label: admin.email }
      : null,
    secondFactor: admin ? async () => checkAdminSecondFactor(admin, code) : undefined,
  })
  if (!admin) throw new HttpError(401, 'No fue posible iniciar sesión') // inalcanzable

  admin.lastLoginAt = new Date()
  const renewed = await rehashIfWeak(admin.passwordHash, password)
  if (renewed) admin.passwordHash = renewed
  await admin.save()
  res.json({ admin: admin.toPublic(), session: { idleMinutes: config.session.idleMs / 60_000 } })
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
