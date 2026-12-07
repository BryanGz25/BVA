import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { Tenant, User } from '../models/index.js'
import { Consent, PasswordResetToken } from '../models/account.js'
import { DeletionRequest } from '../models/governance.js'
import { issuePasswordReset, resetWithToken } from '../services/passwordReset.js'
import { revokeUserSessions } from '../services/userAccess.js'
import { RETAINED_AFTER_DELETION } from '../services/dataRetention.js'
import { audited } from '../utils/audit.js'
import { clientIp } from '../utils/clientIp.js'
import { companyUser } from '../utils/companyUser.js'
import { HttpError } from '../utils/httpError.js'
import { matchesPassword } from '../utils/password.js'
import { validatedQuery } from '../middlewares/validateRequest.js'
import type { pageSchema } from '../validators/common.js'
import { validated } from '../middlewares/validateRequest.js'
import type { forgotSchema, passwordChangeSchema, profileSchema, resetSchema } from '../validators/auth.js'

const FORGOT_REPLY = { ok: true, message: 'Si los datos corresponden a una cuenta activa, enviamos un enlace a su correo. Vence en 30 minutos.' }

/**
 * POST /api/auth/forgot  { email }
 * Siempre responde lo mismo (202), exista o no la cuenta: no revela quién está registrado.
 * Por cada cuenta activa de ese correo (en negocios en prueba o activos) envía un enlace de un
 * solo uso que vence en 30 minutos; el correo dice de qué negocio es.
 */
export async function forgotPassword(req: Request, res: Response): Promise<void> {
  const { email: address } = validated<typeof forgotSchema>(res)

  const users = await User.findAll({ where: { email: address, status: 'active' }, limit: 10 })
  const tenants = users.length
    ? await Tenant.findAll({ where: { id: users.map((u) => u.tenantId), status: { [Op.in]: ['trial', 'active'] } } })
    : []
  for (const tenant of tenants) {
    const user = users.find((u) => String(u.tenantId) === String(tenant.id))!
    await audited(req, async (transaction) => {
      const sent = await issuePasswordReset(
        { tenantId: tenant.id, userId: user.id, email: user.email, fullName: user.fullName, tenantSlug: tenant.slug, tenantName: tenant.name },
        { ip: clientIp(req), transaction },
      )
      return { result: sent, entry: { action: 'auth.password_forgot', tenantId: tenant.id, entityType: 'user', entityId: user.id, metadata: { sent } } }
    })
  }
  res.status(202).json(FORGOT_REPLY)
}

/**
 * POST /api/auth/reset  { token, password }
 * Usa el enlace una sola vez (actualización condicional), cambia la contraseña, cierra todas las
 * sesiones del usuario y anula los demás enlaces. No libera bloqueos de seguridad: eso solo lo
 * hace el super administrador.
 */
export async function resetPassword(req: Request, res: Response): Promise<void> {
  const { token, password } = validated<typeof resetSchema>(res)
  // La política de la contraseña (ValidationError → 400) se aplica antes de tocar el enlace.
  await resetWithToken(req, token, await User.hashPassword(password))
  res.json({ ok: true })
}

/** PATCH /api/auth/me  { fullName } — el usuario edita sus propios datos. */
export async function updateMe(req: Request, res: Response): Promise<void> {
  const me = companyUser(req)
  const { fullName } = validated<typeof profileSchema>(res)
  const user = await User.findOne({ where: { tenantId: me.tenantId, id: me.id } })
  if (!user) throw new HttpError(404, 'Usuario no encontrado')
  const updated = await audited(req, async (transaction) => {
    await user.update({ fullName }, { transaction })
    return { result: user.toPublic(), entry: { action: 'account.profile_update', tenantId: me.tenantId, entityType: 'user', entityId: me.id } }
  })
  res.json({ user: updated })
}

/**
 * POST /api/auth/password  { currentPassword, newPassword }
 * Exige la contraseña actual. Cierra las demás sesiones del usuario (conserva la actual).
 */
export async function changePassword(req: Request, res: Response): Promise<void> {
  const me = companyUser(req)
  const { currentPassword, newPassword } = validated<typeof passwordChangeSchema>(res)
  const user = await User.scope('withPassword').findOne({ where: { tenantId: me.tenantId, id: me.id } })
  if (!user || !(await matchesPassword(user.passwordHash, currentPassword))) {
    throw new HttpError(403, 'La contraseña actual no es correcta')
  }
  const passwordHash = await User.hashPassword(newPassword)
  await audited(req, async (transaction) => {
    await user.update({ passwordHash }, { transaction })
    await revokeUserSessions(me.id, 'password_change', transaction, me.sessionId)
    await PasswordResetToken.update({ usedAt: new Date() }, { where: { userId: me.id, usedAt: null }, transaction })
    return { result: null, entry: { action: 'account.password_change', tenantId: me.tenantId, entityType: 'user', entityId: me.id } }
  })
  res.json({ ok: true })
}

/** GET /api/account/consents — los consentimientos que dio el propio usuario. */
export async function myConsents(req: Request, res: Response): Promise<void> {
  const me = companyUser(req)
  const rows = await Consent.findAll({ where: { subjectKind: 'user', subjectId: me.id, tenantId: me.tenantId }, order: [['createdAt', 'DESC']], limit: 100 })
  res.json({ items: rows.map((row) => row.toPublic()) })
}

/**
 * GET /api/tenant/consents?page= — consentimientos dados a la empresa (owner, admin y auditor).
 * Para los usuarios incluye el nombre; nunca la IP ni el navegador.
 */
export async function tenantConsents(req: Request, res: Response): Promise<void> {
  const me = companyUser(req)
  const { limit, offset, page } = validatedQuery<typeof pageSchema>(res)
  const { rows, count } = await Consent.findAndCountAll({ where: { tenantId: me.tenantId }, order: [['createdAt', 'DESC']], limit, offset })
  const userIds = rows.filter((row) => row.subjectKind === 'user').map((row) => row.subjectId)
  const users = userIds.length ? await User.findAll({ where: { tenantId: me.tenantId, id: userIds }, attributes: ['id', 'fullName'] }) : []
  const names = new Map(users.map((u) => [String(u.id), u.fullName]))
  res.json({
    page,
    total: count,
    items: rows.map((row) => ({ ...row.toPublic(), subjectName: row.subjectKind === 'user' ? (names.get(String(row.subjectId)) ?? null) : null })),
  })
}

/** GET /api/tenant/deletion-requests — bajas de cuenta de la empresa (owner, admin y auditor). */
export async function tenantDeletionRequests(req: Request, res: Response): Promise<void> {
  const me = companyUser(req)
  const rows = await DeletionRequest.findAll({
    where: { tenantId: me.tenantId },
    include: [{ model: User, attributes: ['id', 'fullName', 'status'] }],
    order: [['createdAt', 'DESC']],
    limit: 100,
  })
  res.json({
    retained: RETAINED_AFTER_DELETION,
    items: rows.map((row) => {
      const user = (row as unknown as { User?: User }).User
      return {
        id: row.id,
        userId: row.userId,
        userName: user?.fullName ?? null,
        status: row.status,
        reason: row.reason ?? null,
        createdAt: row.createdAt,
        resolvedAt: row.resolvedAt ?? null,
      }
    }),
  })
}
