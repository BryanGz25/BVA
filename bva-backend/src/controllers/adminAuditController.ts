import type { Request, Response } from 'express'
import { Op, type WhereOptions } from 'sequelize'
import { AuditLog, LoginAttempt } from '../models/security.js'
import { withTenantNames } from '../utils/names.js'
import { escapeLike } from '../utils/sanitize.js'
import { validatedQuery } from '../middlewares/validateRequest.js'
import type { auditListSchema, loginListSchema } from '../validators/audit.js'

/**
 * GET /api/admin/audit-logs?action=&tenantId=&actor=&from=&to=&page=
 * Bitácora de todo lo que se hace en la plataforma. Solo lectura: no hay rutas para cambiarla.
 */
export async function listAuditLogs(_req: Request, res: Response): Promise<void> {
  const { limit, offset, page, action, tenantId, actor, from, to } = validatedQuery<typeof auditListSchema>(res)

  const where: WhereOptions = {
    // "tenant." encuentra tenant.create, tenant.update… (prefijo literal, sin comodines del usuario)
    ...(action ? { action: { [Op.like]: `${escapeLike(action)}%` } } : {}),
    ...(tenantId ? { tenantId } : {}),
    ...(actor ? { actorLabel: { [Op.like]: `%${escapeLike(actor)}%` } } : {}),
    ...(from || to
      ? { createdAt: { ...(from ? { [Op.gte]: from } : {}), ...(to ? { [Op.lte]: to } : {}) } }
      : {}),
  }
  const { rows, count } = await AuditLog.findAndCountAll({ where, limit, offset, order: [['id', 'DESC']] })
  res.json({ items: await withTenantNames(rows), total: count, page, limit })
}

/** GET /api/admin/logins?success=&ip=&identifier=&page= — historial de ingresos, correctos y fallidos. */
export async function listLogins(_req: Request, res: Response): Promise<void> {
  const { limit, offset, page, success, ip, identifier } = validatedQuery<typeof loginListSchema>(res)
  const where: WhereOptions = {
    ...(success !== undefined ? { success } : {}),
    ...(ip ? { ip } : {}),
    ...(identifier ? { identifier: { [Op.like]: `%${escapeLike(identifier)}%` } } : {}),
  }
  const { rows, count } = await LoginAttempt.findAndCountAll({ where, limit, offset, order: [['id', 'DESC']] })
  res.json({ items: rows, total: count, page, limit })
}
