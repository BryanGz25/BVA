import { recoverWahaMessages } from './services/wahaService.js'
import { config } from './config/env.js'
import { pingDatabase, sequelize } from './config/db.js'
import './models/index.js'
import { createApp } from './app.js'
import { syncAgentCatalog } from './services/agentService.js'
import { ensureAgentProducts } from './services/agentCatalog.js'
import { migrate, pendingMigrations } from './migrations/index.js'
import { runMaintenance } from './services/maintenance.js'
import { runAgentScheduleTick } from './services/agentScheduler.js'
import { runFollowUpTick } from './services/agentFollowUps.js'
import { expireApprovals } from './services/agendaApprovals.js'
import { ensurePlatformTenant } from './services/platformTenant.js'
import { logger } from './utils/logger.js'
import { createShutdown } from './utils/shutdown.js'

/**
 * En desarrollo la base se pone al día sola. En producción no se altera al arrancar: si faltan
 * migraciones, la API no levanta y pide ejecutarlas (con respaldo previo).
 */
async function prepareSchema(): Promise<void> {
  if (!config.isProduction) {
    await migrate(sequelize)
    return
  }
  const pending = await pendingMigrations(sequelize)
  if (pending.length) throw new Error(`Faltan migraciones (${pending.join(', ')}). Ejecute: node dist/scripts/migrate.js`)
}

/** Arranque: verifica MySQL, levanta la API y cierra limpio al recibir SIGTERM/SIGINT. */
async function start(): Promise<void> {
  await pingDatabase()
  await prepareSchema()
  await syncAgentCatalog()
  await ensureAgentProducts()
  await ensurePlatformTenant()
  if (config.waha) await recoverWahaMessages(config.waha)
  const server = createApp().listen(config.port, () => {
    logger.info('API de BVA escuchando', { url: `http://localhost:${config.port}/api` })
  })

  // Cada hora: historial de ingresos viejo y sesiones vencidas o revocadas.
  void runMaintenance()
  const maintenance = setInterval(() => void runMaintenance(), 3_600_000)
  maintenance.unref()

  // Cada minuto: los agentes con licencia que tienen turno trabajan solos (AGENTS_SCHEDULER=off lo apaga).
  const schedule = process.env.AGENTS_SCHEDULER === 'off'
    ? null
    : setInterval(() => {
        void runAgentScheduleTick().catch((error: unknown) => logger.error('fallo del horario de agentes', { error }))
        void runFollowUpTick().catch((error: unknown) => logger.error('fallo del seguimiento de agentes', { error }))
        // Citas «por aprobar» vencidas: se libera el hueco y se avisa al cliente y al equipo.
        void expireApprovals().catch((error: unknown) => logger.error('fallo al vencer citas por aprobar', { error }))
      }, 60_000)
  schedule?.unref()

  const shutdown = createShutdown({
    server,
    cleanup: async () => {
      clearInterval(maintenance)
      if (schedule) clearInterval(schedule)
      await sequelize.close()
    },
  })
  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT', () => shutdown('SIGINT'))
}

// Un error no controlado deja el proceso en un estado dudoso: se registra y se reinicia limpio.
process.on('unhandledRejection', (reason) => {
  logger.error('fatal: promesa rechazada sin manejar', { error: reason })
  process.exit(1)
})
process.on('uncaughtException', (error) => {
  logger.error('fatal: excepción sin manejar', { error })
  process.exit(1)
})

start().catch((error: unknown) => {
  logger.error('no se pudo arrancar la API', { error })
  process.exit(1)
})
