import { Op, type Transaction } from 'sequelize'
import { AgentToken } from '../models/agents.js'
import { PasswordResetToken } from '../models/account.js'
import { Session } from '../models/security.js'
import type { Id } from '../models/shared.js'

export type RevokeOptions = {
  reason: string
  transaction?: Transaction
  /** Sesión que se conserva (p. ej. la del propio usuario que cambia su contraseña). */
  keepSessionId?: string
  /** Revocar también los tokens de agente que creó el usuario. Por defecto, sí. */
  agentTokens?: boolean
}

/**
 * Corta el acceso de un usuario de empresa: cierra sus sesiones, anula sus enlaces de
 * restablecimiento pendientes y (por defecto) revoca los tokens de agente que creó.
 * Se usa al desactivarlo, al darlo de baja o al quitarle el rol de owner/admin.
 */
export async function revokeUserAccess(tenantId: Id, userId: Id, options: RevokeOptions): Promise<void> {
  const { reason, transaction, keepSessionId, agentTokens = true } = options
  const now = new Date()
  await revokeUserSessions(userId, reason, transaction, keepSessionId)
  await PasswordResetToken.update({ usedAt: now }, { where: { tenantId, userId, usedAt: null }, transaction })
  if (agentTokens) {
    await AgentToken.update({ revokedAt: now }, { where: { tenantId, createdBy: userId, revokedAt: null }, transaction })
  }
}

/** Solo cierra las sesiones (cambio o restablecimiento de contraseña). */
export async function revokeUserSessions(userId: Id, reason: string, transaction?: Transaction, keepSessionId?: string): Promise<void> {
  await Session.update(
    { revokedAt: new Date(), revokedReason: reason },
    {
      where: { kind: 'user', subjectId: userId, revokedAt: null, ...(keepSessionId ? { id: { [Op.ne]: keepSessionId } } : {}) },
      transaction,
    },
  )
}
