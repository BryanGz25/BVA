import { Op, type Transaction } from 'sequelize'
import { AgentToken, Session } from '../models/index.js'
import { PasswordResetToken } from '../models/account.js'
import type { Id } from '../models/shared.js'

export type RevokeUserAccessOptions = {
  /** Transacción del cambio que lo provoca (desactivar, anonimizar…): todo o nada. */
  transaction?: Transaction
  /** Motivo que queda en las sesiones cerradas (máximo 30 caracteres). */
  reason?: string
}

export type RevokedAccess = { sessions: number; agentTokens: number }

/** Solo cierra las sesiones (cambio o restablecimiento de contraseña). */
export async function revokeUserSessions(userId: Id, reason: string, transaction?: Transaction, keepSessionId?: string): Promise<number> {
  const [affected] = await Session.update(
    { revokedAt: new Date(), revokedReason: reason.slice(0, 30) },
    {
      where: { kind: 'user', subjectId: userId, revokedAt: null, ...(keepSessionId ? { id: { [Op.ne]: keepSessionId } } : {}) },
      transaction,
    },
  )
  return affected
}

/**
 * Corta todo acceso de un usuario de empresa: cierra sus sesiones, anula sus enlaces de
 * restablecimiento pendientes y revoca los tokens de agente que creó (n8n, tareas autónomas).
 * Úselo siempre que un usuario deje de estar activo (desactivado, anonimizado, eliminado o cambio
 * a un rol sin permiso para tokens), dentro de la misma transacción que el cambio.
 *
 * `verifyAgentAuth` además rechaza los tokens cuyo creador ya no está activo, así que aunque
 * alguien olvide llamar esto los tokens dejan de servir; revocarlos deja el estado explícito.
 */
export async function revokeUserAccess(userId: Id, { transaction, reason = 'account_disabled' }: RevokeUserAccessOptions = {}): Promise<RevokedAccess> {
  const sessions = await revokeUserSessions(userId, reason, transaction)
  const now = new Date()
  await PasswordResetToken.update({ usedAt: now }, { where: { userId, usedAt: null }, transaction })
  const [agentTokens] = await AgentToken.update(
    { revokedAt: now },
    { where: { createdBy: userId, revokedAt: null, expiresAt: { [Op.gt]: now } }, transaction },
  )
  return { sessions, agentTokens }
}
