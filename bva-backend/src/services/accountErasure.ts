import type { Transaction } from 'sequelize'
import { AgentRun, DeletionRequest, LoginAttempt, LoginChallenge, PasswordResetToken, Session, User } from '../models/index.js'
import type { Id } from '../models/shared.js'

/** IP que reemplaza a la real en columnas que no admiten vacío. */
export const ERASED_IP = '0.0.0.0'
export const ERASED_TEXT = 'Dato eliminado por baja de cuenta'

export type ErasedCounts = { sessions: number; loginAttempts: number; agentRuns: number; challenges: number; resetTokens: number }

/**
 * Borra los datos personales de un usuario dado de baja (RF-08, Ley 8968). La fila del usuario se
 * conserva anonimizada para que la bitácora siga coherente. Lo que queda está en
 * `RETAINED_AFTER_DELETION` (services/dataRetention.ts). Se llama dentro de la transacción que
 * resuelve la baja: todo o nada.
 */
export async function erasePersonalData(userId: Id, tenantId: Id, unusablePasswordHash: string, transaction: Transaction): Promise<ErasedCounts> {
  await User.update(
    {
      email: `eliminado-${userId}@anonimo.invalid`,
      fullName: 'Usuario eliminado',
      status: 'disabled',
      passwordHash: unusablePasswordHash,
      googleSub: null,
    },
    { where: { id: userId, tenantId }, transaction },
  )
  // El motivo es texto libre: puede contener datos personales.
  await DeletionRequest.update({ reason: null }, { where: { userId, tenantId }, transaction })
  const [sessions] = await Session.update(
    { ip: ERASED_IP, userAgent: null },
    { where: { kind: 'user', subjectId: userId }, transaction },
  )
  // `identifier` guarda el correo con que se intentó entrar.
  const [loginAttempts] = await LoginAttempt.update(
    { identifier: `eliminado-${userId}`, ip: ERASED_IP, userAgent: null },
    { where: { kind: 'user', subjectId: userId }, transaction },
  )
  // Lo que el usuario escribió al pedir una ejecución. El resultado es de la empresa y se queda.
  const [agentRuns] = await AgentRun.update({ inputSummary: ERASED_TEXT }, { where: { userId, tenantId }, transaction })
  // Pasos de ingreso pendientes: pueden traer el `sub` de Google o el correo.
  const challenges = await LoginChallenge.destroy({ where: { subjectKind: 'user', subjectId: userId }, transaction })
  const resetTokens = await PasswordResetToken.destroy({ where: { userId }, transaction })
  return { sessions, loginAttempts, agentRuns, challenges, resetTokens }
}
