/**
 * Herramienta de línea de comandos para quien administra el servidor (no es una ruta de la API).
 *
 *   ADMIN_PASSWORD=... npm run admin -- create correo@bva.cr "Nombre Apellido"
 *   npm run admin -- unblock-ip 203.0.113.5
 *   npm run admin -- unblock-admin correo@bva.cr
 *   npm run admin -- platform "BVA Business Solutions"   (crea o marca la empresa de plataforma)
 *
 * `create` crea el primer super administrador. `unblock-*` es la salida de emergencia por si el
 * propio super administrador queda bloqueado (solo otro super administrador puede desbloquear
 * desde el panel). Todo queda en la bitácora como actor "system".
 */
import { sequelize } from '../config/db.js'
import { migrate } from '../migrations/index.js'
import { config } from '../config/env.js'
import { SuperAdmin } from '../models/SuperAdmin.js'
import { AuditLog, SecurityBlock } from '../models/security.js'
import { Tenant } from '../models/index.js'
import { ensurePlatformTenant } from '../services/platformTenant.js'

const system = { actorKind: 'system', actorId: null, actorLabel: 'cli', ip: null, userAgent: null } as const

async function main(): Promise<void> {
  const [command, first, second] = process.argv.slice(2)
  await migrate(sequelize)

  if (command === 'create' && first && second) {
    const admin = await SuperAdmin.createAdmin({ email: first, password: process.env.ADMIN_PASSWORD ?? '', fullName: second })
    await AuditLog.record(system, { action: 'admin.create', entityType: 'super_admin', entityId: admin.id, metadata: { email: admin.email } })
    console.log(`Super administrador creado: ${admin.email}`)
  } else if (command === 'unblock-ip' && first) {
    const blocks = await SecurityBlock.findAll({ where: { kind: 'ip', ip: first, releasedAt: null } })
    for (const block of blocks) await SecurityBlock.release(block.id, 0)
    await AuditLog.record(system, { action: 'security.unblock.ip', entityType: 'ip', entityId: first })
    console.log(`Bloqueos de IP liberados: ${blocks.length}`)
  } else if (command === 'unblock-admin' && first) {
    const admin = await SuperAdmin.findOne({ where: { email: first.toLowerCase() } })
    if (!admin) throw new Error('No existe ese super administrador')
    const blocks = await SecurityBlock.findAll({ where: { kind: 'user', subjectKind: 'super_admin', subjectId: admin.id, releasedAt: null } })
    for (const block of blocks) await SecurityBlock.release(block.id, admin.id)
    await AuditLog.record(system, { action: 'security.unblock.user', entityType: 'super_admin', entityId: admin.id })
    console.log(`Bloqueos de cuenta liberados: ${blocks.length}`)
  } else if (command === 'platform') {
    // El identificador de BVA está reservado en la API: la empresa de plataforma se crea o marca aquí.
    const slug = config.agents.platformTenantSlug
    await Tenant.findOrCreate({ where: { slug }, defaults: { slug, name: first ?? 'BVA Business Solutions', status: 'active' } })
    const id = await ensurePlatformTenant()
    await AuditLog.record(system, { action: 'tenant.platform', tenantId: id, entityType: 'tenant', entityId: id })
    console.log(`Empresa de plataforma: id ${id}`)
  } else {
    console.log('Uso: admin create <correo> "<nombre>" | admin platform ["<nombre>"] | admin unblock-ip <ip> | admin unblock-admin <correo>')
    process.exitCode = 1
  }
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(() => sequelize.close())
