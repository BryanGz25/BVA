import type { Request, Response } from 'express'
import { clearIpBlockCache, SecurityBlock, Session, type SubjectKind } from '../models/security.js'
import type { Id } from '../models/shared.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { accountEmails, withTenantNames } from '../utils/names.js'
import { validated, validatedQuery } from '../middlewares/validateRequest.js'
import type { blockListSchema, newBlockSchema } from '../validators/security.js'
import type { pageSchema } from '../validators/common.js'

/** GET /api/admin/security/blocks?active=true — bloqueos por IP y por cuenta. */
export async function listBlocks(_req: Request, res: Response): Promise<void> {
  const { limit, offset, page, onlyActive } = validatedQuery<typeof blockListSchema>(res)
  const { rows, count } = await SecurityBlock.findAndCountAll({
    where: onlyActive ? { releasedAt: null } : {},
    limit,
    offset,
    order: [['id', 'DESC']],
  })
  res.json({ items: rows, total: count, page, limit })
}

/** POST /api/admin/security/blocks  { kind: 'ip', ip, reason } — bloqueo manual de una IP. */
export async function createBlock(req: Request, res: Response): Promise<void> {
  const { ip, reason } = validated<typeof newBlockSchema>(res)

  // Bloqueo y bitácora en la misma transacción; si la IP ya estaba bloqueada no se registra nada.
  await audited(req, async (transaction) => {
    const created = await SecurityBlock.blockIp(ip, reason, req.user!.id, { transaction })
    if (!created) throw new HttpError(409, 'Esa IP ya está bloqueada')
    return { result: null, entry: { action: 'security.block.ip.manual', entityType: 'ip', entityId: ip, metadata: { ip, reason } } }
  })
  clearIpBlockCache(ip)
  res.status(201).json({ ok: true })
}

/**
 * DELETE /api/admin/security/blocks/:id — desbloquea una IP o una cuenta.
 * Solo el super administrador puede hacerlo (toda esta ruta exige su sesión).
 */
export async function releaseBlock(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string
  const block = await audited(req, async (transaction) => {
    const released = await SecurityBlock.release(id, req.user!.id, { transaction })
    if (!released) throw new HttpError(404, 'Bloqueo no encontrado o ya liberado')
    return {
      result: released,
      entry: { action: `security.unblock.${released.kind}`, entityType: 'security_block', entityId: released.id, metadata: { label: released.label, reason: released.reason } },
    }
  })
  if (block.ip) clearIpBlockCache(block.ip)
  res.json({ released: block })
}

/**
 * GET /api/admin/security/sessions — sesiones abiertas ahora mismo. La vigencia (sin revocar, con
 * actividad reciente y dentro de su vida máxima) se filtra en la consulta, antes de paginar:
 * así el total y las páginas cuadran.
 */
export async function listSessions(_req: Request, res: Response): Promise<void> {
  const { limit, offset, page } = validatedQuery<typeof pageSchema>(res)
  const { rows, count } = await Session.findAndCountAll({ where: Session.activeWhere(), limit, offset, order: [['lastActivityAt', 'DESC']] })
  const idsOf = (kind: SubjectKind) => rows.filter((row) => row.kind === kind).map((row) => row.subjectId)
  const [items, users, admins] = await Promise.all([withTenantNames(rows), accountEmails('user', idsOf('user')), accountEmails('super_admin', idsOf('super_admin'))])
  const email = (row: { kind: SubjectKind; subjectId: Id }) => (row.kind === 'user' ? users : admins).get(String(row.subjectId)) ?? null
  res.json({ items: items.map((item) => ({ ...item, email: email(item) })), total: count, page, limit })
}

/** DELETE /api/admin/security/sessions/:sessionId — cierra una sesión a la fuerza. */
export async function revokeSession(req: Request, res: Response): Promise<void> {
  const sessionId = req.params.sessionId as string
  await audited(req, async () => {
    await Session.revoke(sessionId, 'admin')
    return { result: null, entry: { action: 'security.session.revoke', entityType: 'session', entityId: sessionId } }
  })
  res.status(204).end()
}
