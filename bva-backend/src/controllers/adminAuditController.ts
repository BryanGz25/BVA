import type { Request, Response } from 'express'
import { Op, type WhereOptions } from 'sequelize'
import { Tenant } from '../models/Tenant.js'
import { AuditLog, LoginAttempt } from '../models/security.js'
import { escapeLike } from '../utils/sanitize.js'
import { dateValue, idParam, pageParams, queryText } from '../utils/validate.js'

/** Movimientos con el nombre de su empresa: en pantalla un número no le dice nada a nadie. */
export async function withTenantNames(rows: AuditLog[]) {
  const ids = [...new Set(rows.flatMap((row) => (row.tenantId == null ? [] : [row.tenantId])))]
  const tenants = ids.length ? await Tenant.findAll({ where: { id: ids }, attributes: ['id', 'name'] }) : []
  const names = new Map(tenants.map((tenant) => [String(tenant.id), tenant.name]))
  return rows.map((row) => ({ ...row.toJSON(), tenantName: names.get(String(row.tenantId)) ?? null }))
}

/**
 * GET /api/admin/audit-logs?action=&tenantId=&actor=&from=&to=&page=
 * Bitácora de todo lo que se hace en la plataforma. Solo lectura: no hay rutas para cambiarla.
 */
export async function listAuditLogs(req: Request, res: Response): Promise<void> {
  const { limit, offset, page } = pageParams(req.query)
  const action = queryText(req.query.action, 80)
  const tenantId = queryText(req.query.tenantId, 18)
  const actor = queryText(req.query.actor, 120)
  const from = queryText(req.query.from, 40)
  const to = queryText(req.query.to, 40)

  const where: WhereOptions = {
    // "tenant." encuentra tenant.create, tenant.update… (prefijo literal, sin comodines del usuario)
    ...(action ? { action: { [Op.like]: `${escapeLike(action)}%` } } : {}),
    ...(tenantId ? { tenantId: idParam(tenantId, 'Empresa') } : {}),
    ...(actor ? { actorLabel: { [Op.like]: `%${escapeLike(actor)}%` } } : {}),
    ...(from || to
      ? { createdAt: { ...(from ? { [Op.gte]: dateValue(from, 'Desde') } : {}), ...(to ? { [Op.lte]: dateValue(to, 'Hasta') } : {}) } }
      : {}),
  }
  const { rows, count } = await AuditLog.findAndCountAll({ where, limit, offset, order: [['id', 'DESC']] })
  res.json({ items: await withTenantNames(rows), total: count, page, limit })
}

/** GET /api/admin/logins?success=&ip=&identifier=&page= — historial de ingresos, correctos y fallidos. */
export async function listLogins(req: Request, res: Response): Promise<void> {
  const { limit, offset, page } = pageParams(req.query)
  const success = queryText(req.query.success, 5)
  const ip = queryText(req.query.ip, 45)
  const identifier = queryText(req.query.identifier, 120)
  const where: WhereOptions = {
    ...(success === 'true' || success === 'false' ? { success: success === 'true' } : {}),
    ...(ip ? { ip } : {}),
    ...(identifier ? { identifier: { [Op.like]: `%${escapeLike(identifier)}%` } } : {}),
  }
  const { rows, count } = await LoginAttempt.findAndCountAll({ where, limit, offset, order: [['id', 'DESC']] })
  res.json({ items: rows, total: count, page, limit })
}
