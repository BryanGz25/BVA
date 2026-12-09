import { Op } from 'sequelize'
import { LoginChallenge, OauthFlow } from '../models/authFlows.js'
import { LoginAttempt, Session } from '../models/security.js'
import { logger } from '../utils/logger.js'
import { pruneWahaMessages } from './wahaService.js'
import { runBillingSweep } from './agentBilling.js'

/** El historial de intentos de ingreso se conserva 90 días; las sesiones terminadas, 7; WhatsApp, 90. */
export const LOGIN_ATTEMPT_DAYS = 90
export const SESSION_DAYS = 7
/** Los pasos intermedios del ingreso (segundo factor, Google) duran minutos: un día después se borran. */
export const LOGIN_STEP_DAYS = 1

/**
 * Limpieza periódica (cada hora desde el arranque). Cada tarea falla por separado y solo se
 * registra: un error aquí no debe tumbar la API.
 */
export async function runMaintenance(): Promise<void> {
  const tasks = [
    { name: 'intentos de ingreso', run: () => LoginAttempt.pruneOlderThan(LOGIN_ATTEMPT_DAYS) },
    { name: 'sesiones terminadas', run: () => Session.pruneEndedBefore(SESSION_DAYS) },
    { name: 'pasos de ingreso vencidos', run: pruneLoginSteps },
    { name: 'mensajes de WhatsApp', run: () => pruneWahaMessages() },
    // Cobro de agentes: compras vencidas, gracia, pausas, cierres y renovaciones simuladas.
    { name: 'cobro de agentes', run: async () => Object.values(await runBillingSweep()).reduce((a, b) => a + b, 0) },
  ]
  for (const task of tasks) {
    try {
      const deleted = await task.run()
      if (deleted) logger.info('limpieza', { task: task.name, deleted })
    } catch (error) {
      logger.error('falló la limpieza', { task: task.name, error })
    }
  }
}

/** Borra los pasos del segundo factor y los intentos de Google que vencieron hace más de un día. */
async function pruneLoginSteps(): Promise<number> {
  const before = new Date(Date.now() - LOGIN_STEP_DAYS * 24 * 3_600_000)
  const steps = await LoginChallenge.destroy({ where: { expiresAt: { [Op.lt]: before } } })
  const flows = await OauthFlow.destroy({ where: { expiresAt: { [Op.lt]: before } } })
  return steps + flows
}
