import type { Request, Response } from 'express'
import { clearIpBlockCache, SecurityBlock, Session, type SubjectKind } from '../models/security.js'
import type { Id } from '../models/shared.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { accountEmails, withTenantNames } from '../utils/names.js'
import { bodyOf, idParam, oneOf, pageParams, queryText, text } from '../utils/validate.js'

const IPV4 = /^(\d{1,3}\.){3}\d{1,3}$/
const IPV6 = /^[0-9a-fA-F:]{2,45}$/

/** GET /api/admin/security/blocks?active=true — bloqueos por IP y por cuenta. */
export async function listBlocks(req: Request, res: Response): Promise<void> {
  const { limit, offset, page } = pageParams(req.query)
  const onlyActive = queryText(req.query.active, 5) !== 'false'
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
  const body = bodyOf(req)
  oneOf(body.kind, ['ip'] as const, 'Tipo')
  const ip = text(body.ip, 'IP', 45)
  if (!IPV4.test(ip) && !IPV6.test(ip)) throw new HttpError(400, 'IP: formato no válido')
  const reason = text(body.reason, 'Motivo', 200)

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
  const id = idParam(req.params.id, 'Bloqueo')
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
export async function listSessions(req: Request, res: Response): Promise<void> {
  const { limit, offset, page } = pageParams(req.query)
  const { rows, count } = await Session.findAndCountAll({ where: Session.activeWhere(), limit, offset, order: [['lastActivityAt', 'DESC']] })
  const idsOf = (kind: SubjectKind) => rows.filter((row) => row.kind === kind).map((row) => row.subjectId)
  const [items, users, admins] = await Promise.all([withTenantNames(rows), accountEmails('user', idsOf('user')), accountEmails('super_admin', idsOf('super_admin'))])
  const email = (row: { kind: SubjectKind; subjectId: Id }) => (row.kind === 'user' ? users : admins).get(String(row.subjectId)) ?? null
  res.json({ items: items.map((item) => ({ ...item, email: email(item) })), total: count, page, limit })
}

/** DELETE /api/admin/security/sessions/:id — cierra una sesión a la fuerza. */
export async function revokeSession(req: Request, res: Response): Promise<void> {
  const sessionId = text(req.params.id, 'Sesión', 36)
  await audited(req, async () => {
    await Session.revoke(sessionId, 'admin')
    return { result: null, entry: { action: 'security.session.revoke', entityType: 'session', entityId: sessionId } }
  })
  res.status(204).end()
}
