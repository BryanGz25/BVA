import type { Request, Response } from 'express'
import { randomBytes } from 'node:crypto'
import { Tenant, User } from '../models/index.js'
import { revokeUserAccess } from '../services/userAccess.js'
import { erasePersonalData, type ErasedCounts } from '../services/accountErasure.js'
import { DeletionRequest } from '../models/governance.js'
import { DELETION_NOTICE_SUBJECT, RETAINED_AFTER_DELETION, deletionNoticeText } from '../services/dataRetention.js'
import { sendMail } from '../services/mailer.js'
import { accountEmails, withTenantNames } from '../utils/names.js'
import { audited } from '../utils/audit.js'
import { notifyAutomation } from '../utils/automation.js'
import { HttpError } from '../utils/httpError.js'
import { hashPassword } from '../utils/password.js'
import { validated, validatedQuery } from '../middlewares/validateRequest.js'
import type { deletionListSchema, deletionResolutionSchema } from '../validators/governance.js'

/** GET /api/admin/deletion-requests?status= — solicitudes de baja de todas las empresas. */
export async function listDeletionRequests(_req: Request, res: Response): Promise<void> {
  const { limit, offset, page, status } = validatedQuery<typeof deletionListSchema>(res)
  const where = status ? { status } : {}
  const { rows, count } = await DeletionRequest.findAndCountAll({ where, order: [['createdAt', 'DESC']], limit, offset })
  const [items, emails] = await Promise.all([withTenantNames(rows), accountEmails('user', rows.map((r) => r.userId))])
  res.json({ page, total: count, items: items.map((item) => ({ ...item, userEmail: emails.get(String(item.userId)) ?? null })) })
}

/**
 * PATCH /api/admin/deletion-requests/:id { status: 'completed' | 'rejected' }
 * Completar anonimiza la cuenta: correo, nombre y Google se reemplazan, la contraseña deja de servir,
 * la cuenta se desactiva, se cierran sus sesiones y se borran IP, motivo y entradas de agentes
 * (services/accountErasure.ts). La fila se conserva para que la bitácora siga
 * siendo coherente. Todo en una transacción con su registro.
 */
export async function resolveDeletionRequest(req: Request, res: Response): Promise<void> {
  if (req.user?.kind !== 'super_admin') throw new HttpError(403, 'No tiene permiso para esta acción')
  const adminId = req.user.id
  const request = await DeletionRequest.findByPk(String(req.params.id))
  if (!request) throw new HttpError(404, 'Solicitud no encontrada')
  if (request.status !== 'pending') throw new HttpError(409, 'La solicitud ya fue resuelta')
  const { status } = validated<typeof deletionResolutionSchema>(res)
  // Datos de contacto tomados ANTES de anonimizar: con ellos se avisa al usuario cómo terminó.
  const [user, tenant] = await Promise.all([
    User.findOne({ where: { id: request.userId, tenantId: request.tenantId } }),
    Tenant.findByPk(request.tenantId),
  ])
  const contact = user ? { email: user.email, fullName: user.fullName } : null
  // Contraseña aleatoria que nadie conoce: el hash ya no corresponde a nada utilizable.
  const unusable = status === 'completed' ? await hashPassword(randomBytes(24).toString('base64url')) : null

  const resolvedAt = new Date()
  const updated = await audited(req, async (transaction) => {
    // UPDATE condicional: si otro super administrador la resolvió a la vez, aquí no cambia nada.
    const [affected] = await DeletionRequest.update(
      { status, resolvedBy: adminId, resolvedAt, pendingUserId: null },
      { where: { id: request.id, status: 'pending' }, transaction },
    )
    if (!affected) throw new HttpError(409, 'La solicitud ya fue resuelta')
    let revoked: Awaited<ReturnType<typeof revokeUserAccess>> | null = null
    let erased: ErasedCounts | null = null
    if (status === 'completed' && unusable) {
      // Sesiones y tokens de agente se cortan primero; después se borran los datos personales.
      revoked = await revokeUserAccess(request.userId, { transaction, reason: 'account_deleted' })
      erased = await erasePersonalData(request.userId, request.tenantId, unusable, transaction)
    }
    await request.reload({ transaction })
    return {
      result: request,
      entry: {
        action: `account.deletion_${status}`,
        tenantId: request.tenantId,
        entityType: 'deletion_request',
        entityId: request.id,
        ...(revoked && erased ? { metadata: { revokedSessions: revoked.sessions, revokedAgentTokens: revoked.agentTokens, erased } } : {}),
      },
    }
  })

  const retained = status === 'completed' ? RETAINED_AFTER_DELETION : []
  if (contact) {
    void sendMail({ to: contact.email, subject: DELETION_NOTICE_SUBJECT[status], text: deletionNoticeText(status, contact.fullName, tenant?.name ?? 'BVA') })
  }
  void notifyAutomation('deletion.resolved', {
    requestId: request.id, tenantId: request.tenantId, status, email: contact?.email ?? null, resolvedAt: resolvedAt.toISOString(),
  })
  res.json({ request: updated.toJSON(), notified: Boolean(contact), retained })
}
