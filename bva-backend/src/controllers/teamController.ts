import type { Request, Response } from 'express'
import type { Transaction } from 'sequelize'
import { Tenant, User } from '../models/index.js'
import { ROLES, USER_AREAS, type UserArea } from '../models/User.js'
import { issuePasswordReset } from '../services/passwordReset.js'
import { revokeUserAccess } from '../services/userAccess.js'
import { audited } from '../utils/audit.js'
import { clientIp } from '../utils/clientIp.js'
import { companyUser, type CompanyUser } from '../utils/companyUser.js'
import { HttpError } from '../utils/httpError.js'
import { bodyOf, idParam, oneOf, text } from '../utils/validate.js'

type Role = (typeof ROLES)[number]
type Changes = { fullName?: string; role?: Role; status?: 'active' | 'disabled'; area?: UserArea | null }

const MANAGERS: readonly string[] = ['owner', 'admin']
/** Dominio con el que quedan las cuentas anonimizadas al completar una baja. */
const ANONYMIZED_DOMAIN = '@anonimo.invalid'

/** Usuario del equipo de la misma empresa. Otro tenant responde 404, igual que si no existiera. */
async function findMember(me: CompanyUser, rawId: unknown, transaction?: Transaction): Promise<User> {
  const target = await User.findOne({ where: { tenantId: me.tenantId, id: idParam(rawId, 'Usuario') }, transaction })
  if (!target) throw new HttpError(404, 'Usuario no encontrado')
  return target
}

/** Un admin no toca a los dueños: solo un owner gestiona a otro owner. */
function assertCanManage(me: CompanyUser, target: User): void {
  if (target.role === 'owner' && me.role !== 'owner') throw new HttpError(403, 'Solo un dueño puede modificar a otro dueño')
}

function readChanges(req: Request): Changes {
  const body = bodyOf(req)
  const changes: Changes = {}
  if (body.fullName !== undefined) changes.fullName = text(body.fullName, 'Nombre', 120, 2)
  if (body.role !== undefined) changes.role = oneOf(body.role, ROLES, 'Rol')
  if (body.status !== undefined) changes.status = oneOf(body.status, ['active', 'disabled'] as const, 'Estado')
  if (body.area !== undefined) changes.area = body.area === null || body.area === '' ? null : oneOf(body.area, USER_AREAS, 'Área')
  if (Object.keys(changes).length === 0) throw new HttpError(400, 'No hay cambios que guardar')
  return changes
}

/**
 * PATCH /api/users/:id  { fullName?, role?, status?, area? } — owner o admin.
 * Reglas: nadie cambia su propio rol ni su estado; un admin no crea ni edita dueños; la empresa
 * nunca se queda sin un dueño activo. Desactivar corta sesiones, enlaces y tokens de agente; quitar
 * el rol de owner/admin revoca los tokens de agente que creó. Todo en una transacción auditada.
 */
export async function updateUser(req: Request, res: Response): Promise<void> {
  const me = companyUser(req)
  const changes = readChanges(req)
  const updated = await audited(req, async (transaction) => {
    const target = await findMember(me, req.params.id, transaction)
    const isSelf = String(target.id) === me.id
    if (isSelf && (changes.role !== undefined || changes.status !== undefined)) {
      throw new HttpError(403, 'No puede cambiar su propio rol ni su estado')
    }
    assertCanManage(me, target)
    if (changes.role === 'owner' && me.role !== 'owner') throw new HttpError(403, 'Solo el dueño puede asignar el rol de dueño')

    if (changes.status === 'active' && target.email.endsWith(ANONYMIZED_DOMAIN)) {
      throw new HttpError(409, 'Esta cuenta fue dada de baja y no se puede reactivar')
    }

    const losesOwner = target.role === 'owner' && target.status === 'active' && ((changes.role && changes.role !== 'owner') || changes.status === 'disabled')
    if (losesOwner) {
      // Se bloquean las filas de los dueños: dos cambios a la vez no dejan la empresa sin dueño.
      const owners = await User.findAll({ where: { tenantId: me.tenantId, role: 'owner', status: 'active' }, transaction, lock: transaction.LOCK.UPDATE })
      if (owners.length <= 1) throw new HttpError(409, 'La empresa debe conservar al menos un dueño activo')
    }

    const before = { role: target.role, status: target.status, area: target.area ?? null }
    await target.update(changes, { transaction })
    if (changes.status === 'disabled' && before.status !== 'disabled') {
      await revokeUserAccess(me.tenantId, target.id, { reason: 'user_disabled', transaction })
    } else if (changes.role && MANAGERS.includes(before.role) && !MANAGERS.includes(changes.role)) {
      await revokeUserAccess(me.tenantId, target.id, { reason: 'role_change', transaction })
    }
    return {
      result: target.toPublic(),
      entry: {
        action: changes.status === 'disabled' ? 'user.disable' : 'user.update',
        tenantId: me.tenantId,
        entityType: 'user',
        entityId: target.id,
        metadata: { before, changes: { ...changes, fullName: changes.fullName ? '(cambiado)' : undefined } },
      },
    }
  })
  res.json({ user: updated })
}

/** POST /api/users/:id/reset-password — owner o admin envían un enlace de restablecimiento al usuario. */
export async function sendUserReset(req: Request, res: Response): Promise<void> {
  const me = companyUser(req)
  const target = await findMember(me, req.params.id)
  assertCanManage(me, target)
  if (target.status !== 'active') throw new HttpError(409, 'El usuario no está activo')
  const tenant = await Tenant.findByPk(me.tenantId)
  if (!tenant) throw new HttpError(404, 'Empresa no encontrada')
  const sent = await audited(req, async (transaction) => {
    const ok = await issuePasswordReset(
      { tenantId: tenant.id, userId: target.id, email: target.email, fullName: target.fullName, tenantSlug: tenant.slug, tenantName: tenant.name },
      { requestedBy: me.id, ip: clientIp(req), transaction },
    )
    return { result: ok, entry: { action: 'user.password_reset_sent', tenantId: me.tenantId, entityType: 'user', entityId: target.id, metadata: { sent: ok } } }
  })
  if (!sent) throw new HttpError(429, 'Ya se enviaron varios enlaces a este usuario. Espere media hora.')
  res.status(202).json({ ok: true })
}
