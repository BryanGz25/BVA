import { config } from './config/env.js'
import { pingDatabase, sequelize, syncDatabase } from './config/db.js'
import { LoginAttempt } from './models/security.js'
import './models/index.js'
import { createApp } from './app.js'
import { syncAgentCatalog } from './services/agentService.js'

/** Arranque: verifica MySQL, levanta la API y cierra limpio al recibir SIGTERM/SIGINT. */
async function start(): Promise<void> {
  await pingDatabase()
  await syncDatabase()
  await syncAgentCatalog()
  const server = createApp().listen(config.port, () => {
    console.log(`API de BVA escuchando en http://localhost:${config.port}/api`)
  })

  // El historial de intentos de ingreso se conserva 90 días.
  const prune = setInterval(() => {
    LoginAttempt.pruneOlderThan(90).catch((error: unknown) => console.error('[limpieza] intentos de ingreso', error))
  }, 3_600_000)
  prune.unref()

  const shutdown = () => {
    clearInterval(prune)
    server.close(async () => {
      await sequelize.close()
      process.exit(0)
    })
  }
  process.on('SIGTERM', shutdown)
  process.on('SIGINT', shutdown)
}

// Un error no controlado deja el proceso en un estado dudoso: se registra y se reinicia limpio.
process.on('unhandledRejection', (reason) => {
  console.error('[fatal] promesa rechazada sin manejar', reason)
  process.exit(1)
})
process.on('uncaughtException', (error) => {
  console.error('[fatal] excepción sin manejar', error)
  process.exit(1)
})

start().catch((error: unknown) => {
  console.error('No se pudo arrancar la API:', error instanceof Error ? error.message : error)
  process.exit(1)
})
