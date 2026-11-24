import { config } from './config/env.js'
import { pingDatabase, sequelize, syncDatabase } from './config/db.js'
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

  const shutdown = () => {
    server.close(async () => {
      await sequelize.close()
      process.exit(0)
    })
  }
  process.on('SIGTERM', shutdown)
  process.on('SIGINT', shutdown)
}

start().catch((error: unknown) => {
  console.error('No se pudo arrancar la API:', error instanceof Error ? error.message : error)
  process.exit(1)
})
