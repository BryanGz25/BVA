import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { SuperAdmin, normalizeEmail } from '../models/SuperAdmin.js'
import { Session } from '../models/security.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { hashPassword, matchesPassword, SUPER_ADMIN_PASSWORD_MIN_LENGTH } from '../utils/password.js'
import { newTotpSecret, otpauthUri, verifyTotp } from '../utils/totp.js'
import { openAdminSecret as open, sealAdminSecret as seal } from '../services/adminTwoFactor.js'
import { validated } from '../middlewares/validateRequest.js'
import type { adminPasswordSchema, newTeamMemberSchema, teamMemberChangesSchema, totpSchema } from '../validators/adminTeam.js'

async function findMember(id: unknown): Promise<SuperAdmin> {
  const admin = await SuperAdmin.findByPk(String(id))
  if (!admin) throw new HttpError(404, 'Administrador no encontrado')
  return admin
}

const me = async (req: Request) => {
  const admin = await SuperAdmin.scope('withPassword').findByPk(req.user!.id)
  if (!admin) throw new HttpError(401, 'Inicie sesión para continuar')
  return admin
}

/** Quedaría el equipo sin ningún dueño activo si `admin` deja de serlo. */
async function lastOwner(admin: SuperAdmin): Promise<boolean> {
  if (admin.adminRole !== 'owner' || admin.status !== 'active') return false
  const others = await SuperAdmin.count({ where: { adminRole: 'owner', status: 'active', id: { [Op.ne]: admin.id } } })
  return others === 0
}

/** GET /api/admin/team — el equipo de BVA con su rol, estado, segundo factor y último ingreso. */
export async function listTeam(_req: Request, res: Response): Promise<void> {
  const rows = await SuperAdmin.findAll({ order: [['status', 'ASC'], ['fullName', 'ASC']] })
  res.json({ items: rows.map((admin) => admin.toPublic()) })
}

/** POST /api/admin/team { email, fullName, adminRole, password } — contraseña temporal de 12 o más. */
export async function createTeamMember(req: Request, res: Response): Promise<void> {
  const { email, fullName, adminRole, password } = validated<typeof newTeamMemberSchema>(res)
  const passwordHash = await hashPassword(password, {}, SUPER_ADMIN_PASSWORD_MIN_LENGTH)
  try {
    const admin = await audited(req, async (transaction) => {
      const created = await SuperAdmin.create({ email: normalizeEmail(email), fullName, adminRole, passwordHash, status: 'active' }, { transaction })
      return { result: created, entry: { action: 'team.create', entityType: 'super_admin', entityId: created.id, metadata: { email: created.email, adminRole } } }
    })
    res.status(201).json({ admin: admin.toPublic() })
  } catch (error) {
    if ((error as { name?: string }).name === 'SequelizeUniqueConstraintError') throw new HttpError(409, 'Ya existe un administrador con ese correo')
    throw error
  }
}

/** PATCH /api/admin/team/:id { adminRole?, status? } — desactivar cierra sus sesiones al instante. */
export async function updateTeamMember(req: Request, res: Response): Promise<void> {
  const admin = await findMember(req.params.id)
  const changes = validated<typeof teamMemberChangesSchema>(res)
  if (String(admin.id) === req.user!.id) throw new HttpError(409, 'No puede cambiar su propio rol ni desactivarse')
  const losesOwner = (changes.adminRole && changes.adminRole !== 'owner') || changes.status === 'disabled'
  if (losesOwner && (await lastOwner(admin))) throw new HttpError(409, 'El equipo necesita al menos un dueño activo')

  const before = { adminRole: admin.adminRole, status: admin.status }
  const updated = await audited(req, async (transaction) => {
    await admin.update({ ...(changes.adminRole ? { adminRole: changes.adminRole } : {}), ...(changes.status ? { status: changes.status } : {}) }, { transaction })
    if (changes.status === 'disabled' || (changes.adminRole && changes.adminRole !== before.adminRole)) {
      // Con un rol nuevo, que vuelva a entrar: así nada queda abierto con el permiso anterior.
      await Session.revokeAllFor('super_admin', admin.id, changes.status === 'disabled' ? 'account_disabled' : 'role_change', { transaction })
    }
    return { result: admin, entry: { action: 'team.update', entityType: 'super_admin', entityId: admin.id, metadata: { before, changes } } }
  })
  res.json({ admin: updated.toPublic() })
}

/** DELETE /api/admin/team/:id/2fa — quita el segundo factor de otro administrador (perdió el teléfono). */
export async function resetTeamMemberTwoFactor(req: Request, res: Response): Promise<void> {
  const admin = await findMember(req.params.id)
  if (String(admin.id) === req.user!.id) throw new HttpError(409, 'Para quitar su propio segundo factor use su cuenta con un código')
  const updated = await audited(req, async (transaction) => {
    await admin.update({ totpSecret: null, totpPending: null, totpLastStep: null }, { transaction })
    await Session.revokeAllFor('super_admin', admin.id, 'two_factor_reset', { transaction })
    return { result: admin, entry: { action: 'team.2fa.reset', entityType: 'super_admin', entityId: admin.id } }
  })
  res.json({ admin: updated.toPublic() })
}

/** POST /api/admin/auth/password { currentPassword, newPassword } — cierra sus otras sesiones. */
export async function changeAdminPassword(req: Request, res: Response): Promise<void> {
  const { currentPassword, newPassword } = validated<typeof adminPasswordSchema>(res)
  const admin = await me(req)
  if (!(await matchesPassword(admin.passwordHash, currentPassword))) throw new HttpError(403, 'La contraseña actual no es correcta')
  const passwordHash = await hashPassword(newPassword, {}, SUPER_ADMIN_PASSWORD_MIN_LENGTH)
  await audited(req, async (transaction) => {
    await admin.update({ passwordHash }, { transaction })
    await Session.update(
      { revokedAt: new Date(), revokedReason: 'password_change' },
      { where: { kind: 'super_admin', subjectId: admin.id, revokedAt: null, id: { [Op.ne]: req.user!.sessionId } }, transaction },
    )
    return { result: null, entry: { action: 'account.password_change', entityType: 'super_admin', entityId: admin.id } }
  })
  res.json({ ok: true })
}

/** POST /api/admin/auth/2fa/setup — secreto nuevo (pendiente hasta confirmar con un código). */
export async function setupTwoFactor(req: Request, res: Response): Promise<void> {
  const admin = await me(req)
  if (admin.totpSecret) throw new HttpError(409, 'Ya tiene el segundo factor activo')
  const secret = newTotpSecret()
  await admin.update({ totpPending: seal(secret) })
  res.json({ secret, uri: otpauthUri(secret, admin.email) })
}

/** POST /api/admin/auth/2fa/enable { code } — el primer código correcto lo activa. */
export async function enableTwoFactor(req: Request, res: Response): Promise<void> {
  const { code } = validated<typeof totpSchema>(res)
  const admin = await me(req)
  if (!admin.totpPending) throw new HttpError(409, 'Primero genere la llave del segundo factor')
  const step = verifyTotp(open(admin.totpPending), code)
  if (step === null) throw new HttpError(422, 'El código no coincide. Revise la hora del teléfono e intente con el siguiente.')
  const updated = await audited(req, async (transaction) => {
    await admin.update({ totpSecret: admin.totpPending, totpPending: null, totpLastStep: step }, { transaction })
    return { result: admin, entry: { action: 'account.2fa.enable', entityType: 'super_admin', entityId: admin.id } }
  })
  res.json({ admin: updated.toPublic() })
}

/** POST /api/admin/auth/2fa/disable { code } — pide un código vigente para apagarlo. */
export async function disableTwoFactor(req: Request, res: Response): Promise<void> {
  const { code } = validated<typeof totpSchema>(res)
  const admin = await me(req)
  if (!admin.totpSecret) throw new HttpError(409, 'No tiene el segundo factor activo')
  if (verifyTotp(open(admin.totpSecret), code, admin.totpLastStep ?? null) === null) throw new HttpError(422, 'El código no es correcto o ya se usó')
  const updated = await audited(req, async (transaction) => {
    await admin.update({ totpSecret: null, totpPending: null, totpLastStep: null }, { transaction })
    return { result: admin, entry: { action: 'account.2fa.disable', entityType: 'super_admin', entityId: admin.id } }
  })
  res.json({ admin: updated.toPublic() })
}
