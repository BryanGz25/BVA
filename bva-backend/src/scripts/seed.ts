/**
 * Datos de prueba para la demo y la revisión (no se usa en producción).
 *
 *   PowerShell:  $env:SEED_PASSWORD='una-clave-de-12-o-mas'; npm run seed
 *   bash:        SEED_PASSWORD='una-clave-de-12-o-mas' npm run seed
 *
 * Crea la empresa de plataforma (BVA) y tres empresas con un usuario por rol (owner, admin, agent,
 * viewer), sus módulos, licencias de agentes, solicitudes y datos de ejemplo de cada módulo.
 * Es idempotente: si algo ya existe, lo deja como está. La contraseña de todos los usuarios de
 * prueba sale de SEED_PASSWORD (nunca se escribe en el repo).
 */
import { sequelize } from '../config/db.js'
import { config } from '../config/env.js'
import { migrate } from '../migrations/index.js'
import { runSeed } from './seedData.js'

async function main(): Promise<void> {
  if (config.isProduction) throw new Error('El seed es solo para desarrollo y demostraciones')
  await migrate(sequelize)
  const summary = await runSeed(process.env.SEED_PASSWORD ?? '')
  console.log(summary.length ? `Usuarios de prueba creados (negocio · rol · correo):\n${summary.join('\n')}` : 'Los datos de prueba ya existían.')
  console.log('Ingrese en /ingresar con el identificador del negocio, el correo y SEED_PASSWORD.')
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(() => sequelize.close())
