import type { Request } from 'express'
import type { Transaction } from 'sequelize'
import { AuditLog, type AuditContext, type AuditEntry } from '../models/security.js'
import { clientIp } from './clientIp.js'

/** Quién hace la acción, tomado de la sesión (nunca de lo que mande el cliente). */
export function auditContext(req: Request): AuditContext {
  return {
    actorKind: req.user ? req.user.kind : 'anonymous',
    actorId: req.user?.id ?? null,
    actorLabel: req.user?.label ?? null,
    ip: clientIp(req),
    userAgent: req.get('user-agent') ?? null,
  }
}

/**
 * Ejecuta un cambio y su registro en la bitácora en una sola transacción: si no se puede
 * registrar, el cambio no se hace (nada queda sin bitácora).
 */
export async function audited<T>(
  req: Request,
  work: (transaction: Transaction) => Promise<{ result: T; entry: AuditEntry | AuditEntry[] }>,
): Promise<T> {
  return auditedAs(auditContext(req), work)
}

/** Lo que hace el propio servidor (el horario de los agentes): queda en la bitácora como «sistema». */
export const systemContext = (label: string): AuditContext => ({ actorKind: 'system', actorId: null, actorLabel: label, ip: null, userAgent: null })

/** Igual que `audited`, con el autor ya resuelto (una petición o el sistema). */
export async function auditedAs<T>(
  context: AuditContext,
  work: (transaction: Transaction) => Promise<{ result: T; entry: AuditEntry | AuditEntry[] }>,
): Promise<T> {
  const sequelize = AuditLog.sequelize
  if (!sequelize) throw new Error('La bitácora no está inicializada')
  return sequelize.transaction(async (transaction) => {
    const { result, entry } = await work(transaction)
    for (const item of Array.isArray(entry) ? entry : [entry]) {
      await AuditLog.record(context, item, transaction)
    }
    return result
  })
}
