/**
 * Herramienta de línea de comandos para quien administra el servidor (no es una ruta de la API).
 *
 *   ADMIN_PASSWORD=... npm run admin -- create correo@bva.cr "Nombre Apellido"
 *   npm run admin -- unblock-ip 203.0.113.5
 *   npm run admin -- unblock-admin correo@bva.cr
 *   npm run admin -- reset-2fa correo@bva.cr        (quita el segundo factor: teléfono perdido)
 *   npm run admin -- platform "BVA Business Solutions"   (crea o marca la empresa de plataforma)
 *
 * `create` crea el primer super administrador. `unblock-*` es la salida de emergencia por si el
 * propio super administrador queda bloqueado (solo otro super administrador puede desbloquear
 * desde el panel). Todo queda en la bitácora como actor "system".
 */
import { sequelize } from '../config/db.js'
import { migrate } from '../migrations/index.js'
import { runAdmin } from './adminCommand.js'

async function main(): Promise<void> {
  await migrate(sequelize)
  await runAdmin(process.argv.slice(2), process.env.ADMIN_PASSWORD ?? '')
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(() => sequelize.close())
