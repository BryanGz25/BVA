import { config } from '../config/env.js'
import { SuperAdmin } from '../models/SuperAdmin.js'
import { AuditLog, SecurityBlock } from '../models/security.js'
import { Tenant } from '../models/index.js'
import { ensurePlatformTenant } from '../services/platformTenant.js'

const system = { actorKind: 'system', actorId: null, actorLabel: 'cli', ip: null, userAgent: null } as const

export async function runAdmin(args: string[], password = ''): Promise<void> {
  const [command, first, second] = args

  if (command === 'create' && first && second) {
    const admin = await SuperAdmin.createAdmin({ email: first, password, fullName: second })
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
    throw new Error('Comando o argumentos no válidos')
  }
}

