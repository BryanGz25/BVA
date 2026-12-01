import { Op, type Transaction } from 'sequelize'
import { AgentToken, Session } from '../models/index.js'
import type { Id } from '../models/shared.js'

export type RevokeUserAccessOptions = {
  /** Transacción del cambio que lo provoca (desactivar, anonimizar…): todo o nada. */
  transaction?: Transaction
  /** Motivo que queda en las sesiones cerradas (máximo 30 caracteres). */
  reason?: string
}

export type RevokedAccess = { sessions: number; agentTokens: number }

/**
 * Corta todo acceso de un usuario de empresa: cierra sus sesiones y revoca los tokens de agente
 * que creó (n8n, tareas autónomas). Úselo siempre que un usuario deje de estar activo
 * (desactivado, anonimizado, eliminado, cambio a un rol sin permiso para tokens…), dentro de la
 * misma transacción que el cambio. Son dos UPDATE en lote, sin importar cuántas filas haya.
 *
 * `verifyAgentAuth` además rechaza los tokens cuyo creador ya no está activo, así que aunque
 * alguien olvide llamar esto los tokens dejan de servir; revocarlos deja el estado explícito.
 */
export async function revokeUserAccess(userId: Id, { transaction, reason = 'account_disabled' }: RevokeUserAccessOptions = {}): Promise<RevokedAccess> {
  const sessions = await Session.revokeAllFor('user', userId, reason.slice(0, 30), { transaction })
  const [agentTokens] = await AgentToken.update(
    { revokedAt: new Date() },
    { where: { createdBy: userId, revokedAt: null, expiresAt: { [Op.gt]: new Date() } }, transaction },
  )
  return { sessions, agentTokens }
}
