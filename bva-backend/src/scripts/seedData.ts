/**
 * Contenido de los datos de prueba (lo ejecuta `seed.ts`). Idempotente: lo que ya existe se deja
 * como está. Todo pasa por los modelos y queda en la bitácora como actor "system".
 */
import { config } from '../config/env.js'
import { AuditLog } from '../models/security.js'
import { ClientRequest, TenantModule } from '../models/platform.js'
import { Tenant, User } from '../models/index.js'
import { ensurePlatformTenant, isPlatformTenant } from '../services/platformTenant.js'
import { grantLicenses, listTenantLicenses } from '../services/agentLicenseService.js'
import { syncAgentCatalog } from '../services/agentService.js'
import type { ModuleKey } from '../config/modules.js'
import { seedSamples } from './seedSamples.js'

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

/** Agentes con licencia de ejemplo para las empresas con el módulo de agentes. */
const DEMO_AGENTS = ['atencion', 'facturas', 'redes', 'analista']

async function enableModules(tenant: Tenant, modules: readonly ModuleKey[]): Promise<void> {
  for (const key of modules) {
    await TenantModule.findOrCreate({ where: { tenantId: tenant.id, moduleKey: key }, defaults: { tenantId: tenant.id, moduleKey: key, enabled: true } })
  }
}

/** Activa por 12 meses solo las licencias que la empresa no tenga vigentes. */
async function license(tenant: Tenant, codes: readonly string[]): Promise<void> {
  const current = await listTenantLicenses(tenant.id, isPlatformTenant(tenant))
  const missing = current.filter((l) => codes.includes(l.code) && !l.licensed).map((l) => l.code)
  if (missing.length) await grantLicenses(tenant.id, missing, 12)
}

async function seedCompany(t: SeedTenant, passwordHash: string, summary: string[]): Promise<void> {
  const [tenant, created] = await Tenant.findOrCreate({
    where: { slug: t.slug },
    defaults: { slug: t.slug, name: t.name, industry: t.industry, primaryColor: t.color, status: t.status },
  })
  if (created) await AuditLog.record(system, { action: 'tenant.create', tenantId: tenant.id, entityType: 'tenant', entityId: tenant.id, metadata: { slug: t.slug } })

  await enableModules(tenant, t.modules)
  for (const role of ROLES) {
    const email = `${role}@${t.slug}.demo.bva.cr`
    const [, made] = await User.findOrCreate({
      where: { tenantId: tenant.id, email },
      defaults: { tenantId: tenant.id, email, passwordHash, fullName: `${role[0]!.toUpperCase()}${role.slice(1)} de ${t.name}`, role, status: 'active' },
    })
    if (made) summary.push(`  ${t.slug.padEnd(16)} ${role.padEnd(7)} ${email}`)
  }
  if ((await ClientRequest.count({ where: { tenantId: tenant.id } })) === 0) {
    for (const r of t.requests) await ClientRequest.create({ tenantId: tenant.id, type: 'contact', source: 'web', ...r })
  }
  if (t.modules.includes('ai_agents')) await license(tenant, DEMO_AGENTS)
  await seedSamples(tenant, t.modules)
}

/** La empresa de plataforma (BVA), marcada con `isPlatform`, con su agente interno de seguimiento. */
async function seedPlatform(summary: string[]): Promise<void> {
  const slug = config.agents.platformTenantSlug
  const [, created] = await Tenant.findOrCreate({
    where: { slug },
    defaults: { slug, name: 'BVA Business Solutions', industry: 'services', status: 'active' },
  })
  const id = await ensurePlatformTenant()
  const platform = id ? await Tenant.findByPk(id) : null
  if (platform) {
    await enableModules(platform, ['ai_agents'])
    await license(platform, ['seguimiento'])
  }
  if (created) summary.push(`  ${slug.padEnd(16)} empresa de plataforma (sin usuarios)`)
}

/** Crea lo que falte y devuelve el resumen de lo nuevo. La base ya debe estar migrada. */
export async function runSeed(password: string): Promise<string[]> {
  if (config.isProduction) throw new Error('El seed es solo para desarrollo y demostraciones')
  // Se valida una vez con la política de contraseñas del sistema (12 caracteres o más).
  const passwordHash = await User.hashPassword(password)
  const summary: string[] = []
  await syncAgentCatalog()
  await seedPlatform(summary)
  for (const t of TENANTS) await seedCompany(t, passwordHash, summary)
  return summary
}
