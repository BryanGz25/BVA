/**
 * Activa la licencia de agentes para una empresa (lo que hará el panel de superadmin).
 *   npm run agents:license -- <slug-empresa> <agente|todos> [meses]
 *   npm run agents:license -- clinica-vida facturas 12
 *   npm run agents:license -- clinica-vida todos
 */
import { AGENTS } from 'bva-agents'
import { sequelize, syncDatabase } from '../config/db.js'
import { Agent, AgentLicense, Tenant } from '../models/index.js'
import { syncAgentCatalog } from '../services/agentService.js'
import { ensurePlatformTenant } from '../services/platformTenant.js'

async function main(): Promise<void> {
  const [slug, which, monthsArg] = process.argv.slice(2)
  if (!slug || !which) throw new Error('Uso: npm run agents:license -- <slug-empresa> <agente|todos> [meses]')
  const months = monthsArg === undefined ? null : Number(monthsArg)
  if (months !== null && (!Number.isInteger(months) || months < 1 || months > 36)) throw new Error('Los meses deben ser un entero entre 1 y 36')

  await syncDatabase()
  await syncAgentCatalog()
  await ensurePlatformTenant()
  const tenant = await Tenant.findOne({ where: { slug } })
  if (!tenant) throw new Error(`No existe la empresa ${slug}`)
  const codes = which === 'todos' ? AGENTS.map((a) => a.code) : [which]

  const now = new Date()
  const activeUntil = months === null ? null : new Date(new Date(now).setUTCMonth(now.getUTCMonth() + months))
  for (const code of codes) {
    const agent = await Agent.findOne({ where: { code } })
    if (!agent) throw new Error(`No existe el agente ${code}`)
    const current = await AgentLicense.findOne({ where: { tenantId: tenant.id, agentId: agent.id, ...AgentLicense.activeAt(now) } })
    if (current) {
      // Renueva sin duplicar: la licencia vigente toma el nuevo vencimiento.
      await current.update({ activeUntil })
    } else {
      await AgentLicense.create({ tenantId: tenant.id, agentId: agent.id, activeFrom: now, activeUntil })
    }
    console.log(`Licencia de ${code} para ${slug}: vigente ${activeUntil ? `hasta ${activeUntil.toISOString().slice(0, 10)}` : 'sin vencimiento'}`)
  }
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(() => sequelize.close())
