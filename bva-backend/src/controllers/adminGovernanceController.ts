import type { Request, Response } from 'express'
import { randomBytes } from 'node:crypto'
import { Session, User } from '../models/index.js'
import { DELETION_STATUSES, DeletionRequest } from '../models/governance.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { hashPassword } from '../utils/password.js'
import { bodyOf, idParam, oneOf, pageParams, queryText } from '../utils/validate.js'

/** GET /api/admin/deletion-requests?status= — solicitudes de baja de todas las empresas. */
export async function listDeletionRequests(req: Request, res: Response): Promise<void> {
  const { limit, offset, page } = pageParams(req.query)
  const status = queryText(req.query.status, 12)
  const where = status ? { status: oneOf(status, DELETION_STATUSES, 'Estado') } : {}
  const { rows, count } = await DeletionRequest.findAndCountAll({ where, order: [['createdAt', 'DESC']], limit, offset })
  res.json({ page, total: count, items: rows.map((r) => r.toJSON()) })
}

/**
 * PATCH /api/admin/deletion-requests/:id { status: 'completed' | 'rejected' }
 * Completar anonimiza la cuenta: correo y nombre se reemplazan, la contraseña deja de servir, la
 * cuenta se desactiva y se cierran sus sesiones. La fila se conserva para que la bitácora siga
 * siendo coherente. Todo en una transacción con su registro.
 */
export async function resolveDeletionRequest(req: Request, res: Response): Promise<void> {
  if (req.user?.kind !== 'super_admin') throw new HttpError(403, 'No tiene permiso para esta acción')
  const adminId = req.user.id
  const request = await DeletionRequest.findByPk(idParam(req.params.id, 'Solicitud'))
  if (!request) throw new HttpError(404, 'Solicitud no encontrada')
  if (request.status !== 'pending') throw new HttpError(409, 'La solicitud ya fue resuelta')
  const status = oneOf(bodyOf(req).status, ['completed', 'rejected'] as const, 'Estado')
  // Contraseña aleatoria que nadie conoce: el hash ya no corresponde a nada utilizable.
  const unusable = status === 'completed' ? await hashPassword(randomBytes(24).toString('base64url')) : null

  const updated = await audited(req, async (transaction) => {
    if (status === 'completed' && unusable) {
      await User.update(
        { email: `eliminado-${request.userId}@anonimo.invalid`, fullName: 'Usuario eliminado', status: 'disabled', passwordHash: unusable },
        { where: { id: request.userId, tenantId: request.tenantId }, transaction },
      )
    }
    await request.update({ status, resolvedBy: adminId, resolvedAt: new Date() }, { transaction })
    return {
      result: request,
      entry: { action: `account.deletion_${status}`, tenantId: request.tenantId, entityType: 'deletion_request', entityId: request.id },
    }
  })
  if (status === 'completed') await Session.revokeAllFor('user', request.userId, 'account_deleted')
  res.json({ request: updated.toJSON() })
}
