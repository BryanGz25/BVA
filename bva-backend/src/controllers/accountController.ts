import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { Tenant, User, ValidationError } from '../models/index.js'
import { Consent, PasswordResetToken } from '../models/account.js'
import { DeletionRequest } from '../models/governance.js'
import { issuePasswordReset, hashResetToken, isResetTokenShape } from '../services/passwordReset.js'
import { revokeUserSessions } from '../services/userAccess.js'
import { RETAINED_AFTER_DELETION } from '../services/dataRetention.js'
import { audited } from '../utils/audit.js'
import { clientIp } from '../utils/clientIp.js'
import { companyUser } from '../utils/companyUser.js'
import { HttpError } from '../utils/httpError.js'
import { matchesPassword } from '../utils/password.js'
import { bodyOf, pageParams, text } from '../utils/validate.js'

const FORGOT_REPLY = { ok: true, message: 'Si los datos corresponden a una cuenta activa, enviamos un enlace a su correo. Vence en 30 minutos.' }
const INVALID_LINK = 'El enlace no es válido o ya venció. Pida uno nuevo.'

/** Convierte un error de política de contraseña en 400. */
async function hashOr400(password: unknown): Promise<string> {
  try {
    return await User.hashPassword(password)
  } catch (error) {
    if (error instanceof ValidationError) throw new HttpError(400, error.message)
    throw error
  }
}

/**
 * POST /api/auth/forgot  { tenantSlug, email }
 * Siempre responde lo mismo (202), exista o no la cuenta: no revela quién está registrado.
 * Si la cuenta existe y está activa, envía un enlace de un solo uso que vence en 30 minutos.
 */
export async function forgotPassword(req: Request, res: Response): Promise<void> {
  const body = bodyOf(req)
  const slug = typeof body.tenantSlug === 'string' ? body.tenantSlug.trim().toLowerCase().slice(0, 63) : ''
  const address = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 254) : ''
  if (!slug || !address) throw new HttpError(400, 'Indique el negocio y el correo')

  const tenant = await Tenant.findActiveBySlug(slug)
  const user = tenant ? await User.findOne({ where: { tenantId: tenant.id, email: address, status: 'active' } }) : null
  if (tenant && user) {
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
  const body = bodyOf(req)
  if (!isResetTokenShape(body.token)) throw new HttpError(400, INVALID_LINK)
  const passwordHash = await hashOr400(body.password)
  const now = new Date()
  const stored = await PasswordResetToken.findOne({ where: { tokenHash: hashResetToken(body.token), usedAt: null, expiresAt: { [Op.gt]: now } } })
  if (!stored) throw new HttpError(400, INVALID_LINK)

  await audited(req, async (transaction) => {
    const [claimed] = await PasswordResetToken.update({ usedAt: now }, { where: { id: stored.id, usedAt: null }, transaction })
    if (claimed !== 1) throw new HttpError(400, INVALID_LINK)
    const [changed] = await User.update({ passwordHash }, { where: { id: stored.userId, tenantId: stored.tenantId, status: 'active' }, transaction })
    if (changed !== 1) throw new HttpError(400, INVALID_LINK)
    await PasswordResetToken.update({ usedAt: now }, { where: { userId: stored.userId, usedAt: null }, transaction })
    await revokeUserSessions(stored.userId, 'password_reset', transaction)
    return { result: null, entry: { action: 'auth.password_reset', tenantId: stored.tenantId, entityType: 'user', entityId: stored.userId } }
  })
  res.json({ ok: true })
}

/** PATCH /api/auth/me  { fullName } — el usuario edita sus propios datos. */
export async function updateMe(req: Request, res: Response): Promise<void> {
  const me = companyUser(req)
  const fullName = text(bodyOf(req).fullName, 'Nombre', 120, 2)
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
  const body = bodyOf(req)
  const user = await User.scope('withPassword').findOne({ where: { tenantId: me.tenantId, id: me.id } })
  if (!user || !(await matchesPassword(user.passwordHash, body.currentPassword))) {
    throw new HttpError(403, 'La contraseña actual no es correcta')
  }
  if (body.newPassword === body.currentPassword) throw new HttpError(400, 'La contraseña nueva debe ser distinta de la actual')
  const passwordHash = await hashOr400(body.newPassword)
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
  const { limit, offset, page } = pageParams(req.query)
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
