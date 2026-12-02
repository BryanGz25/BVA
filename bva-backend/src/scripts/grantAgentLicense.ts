/**
 * Activa la licencia de agentes para una empresa. Lo mismo se hace desde el panel de
 * super administrador (PUT /api/admin/tenants/:id/agent-licenses); ambos usan services/agentLicenseService.
 *   npm run agents:license -- <slug-empresa> <agente|todos> [meses]
 *   npm run agents:license -- clinica-vida facturas 12
 *   npm run agents:license -- clinica-vida todos
 */
import { AGENTS } from 'bva-agents'
import { sequelize } from '../config/db.js'
import { migrate } from '../migrations/index.js'
import { Tenant } from '../models/index.js'
import { syncAgentCatalog } from '../services/agentService.js'
import { ensurePlatformTenant } from '../services/platformTenant.js'
import { grantLicenses, isLicenseMonths, licenseEnd } from '../services/agentLicenseService.js'

async function main(): Promise<void> {
  const [slug, which, monthsArg] = process.argv.slice(2)
  if (!slug || !which) throw new Error('Uso: npm run agents:license -- <slug-empresa> <agente|todos> [meses]')
  const months = monthsArg === undefined ? null : Number(monthsArg)
  if (!isLicenseMonths(months)) throw new Error('Los meses deben ser un entero entre 1 y 36')

  await migrate(sequelize)
  await syncAgentCatalog()
  await ensurePlatformTenant()
  const tenant = await Tenant.findOne({ where: { slug } })
  if (!tenant) throw new Error(`No existe la empresa ${slug}`)
  const codes = which === 'todos' ? AGENTS.map((a) => a.code) : [which]

  const now = new Date()
  await sequelize.transaction((transaction) => grantLicenses(tenant.id, codes, months, transaction, now))
  const activeUntil = licenseEnd(now, months)
  for (const code of codes) {
    console.log(`Licencia de ${code} para ${slug}: vigente ${activeUntil ? `hasta ${activeUntil.toISOString().slice(0, 10)}` : 'sin vencimiento'}`)
  }
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(() => sequelize.close())
