import { LoginAttempt, Session } from '../models/security.js'
import { logger } from '../utils/logger.js'
import { pruneWahaMessages } from './wahaService.js'
import { runBillingSweep } from './agentBilling.js'

/** El historial de intentos de ingreso se conserva 90 días; las sesiones terminadas, 7; WhatsApp, 90. */
export const LOGIN_ATTEMPT_DAYS = 90
export const SESSION_DAYS = 7

/**
 * Limpieza periódica (cada hora desde el arranque). Cada tarea falla por separado y solo se
 * registra: un error aquí no debe tumbar la API.
 */
export async function runMaintenance(): Promise<void> {
  const tasks = [
    { name: 'intentos de ingreso', run: () => LoginAttempt.pruneOlderThan(LOGIN_ATTEMPT_DAYS) },
    { name: 'sesiones terminadas', run: () => Session.pruneEndedBefore(SESSION_DAYS) },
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
