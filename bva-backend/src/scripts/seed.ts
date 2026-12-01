/**
 * Datos de prueba para la demo y la revisión (no se usa en producción).
 *
 *   PowerShell:  $env:SEED_PASSWORD='una-clave-de-12-o-mas'; npm run seed
 *   bash:        SEED_PASSWORD='una-clave-de-12-o-mas' npm run seed
 *
 * Crea tres empresas con un usuario por rol (owner, admin, agent, viewer), sus módulos y
 * solicitudes de sus clientes. Es idempotente: si algo ya existe, lo deja como está.
 * La contraseña de todos los usuarios de prueba sale de SEED_PASSWORD (nunca se escribe en el repo).
 * Todo pasa por los modelos (sin SQL a mano) y queda en la bitácora como actor "system".
 */
import { sequelize } from '../config/db.js'
import { migrate } from '../migrations/index.js'
import { config } from '../config/env.js'
import { AuditLog } from '../models/security.js'
import { ClientRequest, TenantModule } from '../models/platform.js'
import { Tenant, User } from '../models/index.js'
import { ensurePlatformTenant } from '../services/platformTenant.js'
import type { ModuleKey } from '../config/modules.js'

const system = { actorKind: 'system', actorId: null, actorLabel: 'seed', ip: null, userAgent: null } as const
const ROLES = ['owner', 'admin', 'agent', 'viewer'] as const

type SeedTenant = {
  slug: string
  name: string
  industry: 'services' | 'health' | 'tourism' | 'ecommerce' | 'other'
  color: string
  status: 'trial' | 'active'
  modules: ModuleKey[]
  requests: { name: string; email: string; message: string }[]
}

const TENANTS: SeedTenant[] = [
  {
    slug: 'selva-verde',
    name: 'Hotel Selva Verde',
    industry: 'tourism',
    color: '#0F766E',
    status: 'active',
    modules: ['crm', 'tourism', 'campaigns', 'ai_agents'],
    requests: [
      { name: 'Laura Méndez', email: 'laura.mendez@ejemplo.cr', message: '¿Tienen disponibilidad para 2 adultos del 12 al 14 de diciembre?' },
      { name: 'Carlos Vega', email: 'carlos.vega@ejemplo.cr', message: 'Quisiera cotizar un paquete para un grupo de 10 personas.' },
    ],
  },
  {
    slug: 'sonria',
    name: 'Clínica Dental Sonría',
    industry: 'health',
    color: '#2F5BFF',
    status: 'active',
    modules: ['crm', 'appointments'],
    requests: [{ name: 'Ana Rojas', email: 'ana.rojas@ejemplo.cr', message: 'Quiero una cita de limpieza dental el sábado.' }],
  },
  {
    slug: 'cafe-la-esquina',
    name: 'Café La Esquina',
    industry: 'ecommerce',
    color: '#8A5A3C',
    status: 'trial',
    modules: ['commerce', 'campaigns'],
    requests: [{ name: 'Diego Solís', email: 'diego.solis@ejemplo.cr', message: '¿Hacen pedidos de café en grano para oficinas?' }],
  },
]

async function main(): Promise<void> {
  if (config.isProduction) throw new Error('El seed es solo para desarrollo y demostraciones')
  const password = process.env.SEED_PASSWORD ?? ''
  await migrate(sequelize)
  // Se valida una vez con la política de contraseñas del sistema (12 caracteres o más).
  const passwordHash = await User.hashPassword(password)
  const summary: string[] = []

  for (const t of TENANTS) {
    const [tenant, created] = await Tenant.findOrCreate({
      where: { slug: t.slug },
      defaults: { slug: t.slug, name: t.name, industry: t.industry, primaryColor: t.color, status: t.status },
    })
    if (created) await AuditLog.record(system, { action: 'tenant.create', tenantId: tenant.id, entityType: 'tenant', entityId: tenant.id, metadata: { slug: t.slug } })

    for (const key of t.modules) {
      await TenantModule.findOrCreate({ where: { tenantId: tenant.id, moduleKey: key }, defaults: { tenantId: tenant.id, moduleKey: key, enabled: true } })
    }
    for (const role of ROLES) {
      const email = `${role}@${t.slug}.demo.bva.cr`
      const [, made] = await User.findOrCreate({
        where: { tenantId: tenant.id, email },
        defaults: { tenantId: tenant.id, email, passwordHash, fullName: `${role[0].toUpperCase()}${role.slice(1)} de ${t.name}`, role, status: 'active' },
      })
      if (made) summary.push(`  ${t.slug.padEnd(16)} ${role.padEnd(7)} ${email}`)
    }
    if ((await ClientRequest.count({ where: { tenantId: tenant.id } })) === 0) {
      for (const r of t.requests) await ClientRequest.create({ tenantId: tenant.id, type: 'contact', source: 'web', ...r })
    }
  }

  // La empresa de plataforma (BVA) se marca con `isPlatform`; el seed la crea si todavía no existe.
  const platformSlug = config.agents.platformTenantSlug
  const [, createdBva] = await Tenant.findOrCreate({
    where: { slug: platformSlug },
    defaults: { slug: platformSlug, name: 'BVA Business Solutions', industry: 'services', status: 'active' },
  })
  await ensurePlatformTenant()
  if (createdBva) summary.push(`  ${platformSlug.padEnd(16)} empresa de plataforma (sin usuarios)`)

  console.log(summary.length ? `Usuarios de prueba creados (negocio · rol · correo):\n${summary.join('\n')}` : 'Los datos de prueba ya existían.')
  console.log('Ingrese en /ingresar con el identificador del negocio, el correo y SEED_PASSWORD.')
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(() => sequelize.close())
