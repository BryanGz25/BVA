/**
 * Pone al día el esquema de la base. En producción se ejecuta antes de arrancar la API:
 *   npm run migrate               (desarrollo)
 *   node dist/scripts/migrate.js  (producción, tras `npm run build`)
 * Haga un respaldo antes de migrar una base con datos.
 */
import { sequelize } from '../config/db.js'
import '../models/index.js'
import { migrate } from '../migrations/index.js'

async function main(): Promise<void> {
  const applied = await migrate(sequelize)
  console.log(applied.length ? `Migraciones aplicadas:\n  ${applied.join('\n  ')}` : 'La base ya estaba al día.')
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(() => sequelize.close())
