import { config } from '../config/env.js'
import { Tenant } from '../models/index.js'
import { HttpError } from '../utils/httpError.js'
import { logger } from '../utils/logger.js'

/**
 * Identificadores que ninguna empresa cliente puede usar: el de BVA y los que parecen partes de
 * la plataforma (subdominios, rutas). Así nadie recibe por error el slug de la empresa de BVA.
 */
export const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  'bva',
  'bva-business-solutions',
  'admin',
  'administrador',
  'api',
  'app',
  'auth',
  'cdn',
  'correo',
  'dashboard',
  'health',
  'ingresar',
  'login',
  'mail',
  'n8n',
  'panel',
  'plataforma',
  'platform',
  'root',
  'soporte',
  'static',
  'status',
  'support',
  'superadmin',
  'system',
  'www',
  config.agents.platformTenantSlug,
])

export const isReservedSlug = (slug: string) => RESERVED_SLUGS.has(slug.trim().toLowerCase())

/** Un identificador reservado no se asigna; la empresa que ya lo tiene (`current`) lo conserva. */
export function assertSlugAllowed(slug: string, current?: string) {
  if (slug !== current && isReservedSlug(slug)) throw new HttpError(400, 'Ese identificador está reservado; elija otro')
}

/** ¿Es la empresa de BVA? Solo ella ve y ejecuta los agentes internos (platformOnly). */
export const isPlatformTenant = (tenant: { isPlatform?: boolean | null } | null | undefined) => tenant?.isPlatform === true

/**
 * Al arrancar: si ninguna empresa está marcada como plataforma, marca la de
 * `BVA_PLATFORM_TENANT_SLUG` (si existe). Una vez marcada, la marca no se mueve sola: cambiarla
 * exige tocar la base a propósito. Devuelve el id de la empresa de plataforma o null.
 */
export async function ensurePlatformTenant(): Promise<string | null> {
  const current = await Tenant.findOne({ where: { isPlatform: true } })
  if (current) return String(current.id)
  const [affected] = await Tenant.update({ isPlatform: true }, { where: { slug: config.agents.platformTenantSlug, isPlatform: false } })
  if (!affected) {
    logger.warn('No hay empresa de plataforma: los agentes internos de BVA no estarán disponibles', {
      slug: config.agents.platformTenantSlug,
    })
    return null
  }
  const marked = await Tenant.findOne({ where: { slug: config.agents.platformTenantSlug } })
  logger.info('Empresa de plataforma marcada', { tenantId: marked?.id ?? null })
  return marked ? String(marked.id) : null
}

/** Un registro dirigido a una empresa (campaña, agente…) exige que esa empresa exista. */
export async function assertTenantExists(tenantId: string | null | undefined) {
  if (tenantId && !(await Tenant.findByPk(tenantId))) throw new HttpError(404, 'Empresa no encontrada')
}
