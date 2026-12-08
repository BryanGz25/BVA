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

/** «Café La Esquina» → «cafe-la-esquina». Mínimo 3 caracteres (si no, «negocio»). */
export function slugFromName(name: string): string {
  const base = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50)
    .replace(/-+$/g, '')
  return base.length >= 3 ? base : 'negocio'
}

/**
 * Identificador libre para una empresa nueva, a partir de su nombre. Ya nadie lo escribe al
 * registrarse: solo se usa en la dirección de su página pública (/sitio/…). Si el nombre está
 * tomado o reservado, le suma un sufijo al azar.
 */
export async function freeSlugFor(name: string, reserved: ReadonlySet<string> = RESERVED_SLUGS): Promise<string> {
  const base = slugFromName(name)
  const taken = async (slug: string) => reserved.has(slug) || isReservedSlug(slug) || (await Tenant.count({ where: { slug } })) > 0
  if (!(await taken(base))) return base
  for (let tries = 0; tries < 5; tries++) {
    const candidate = `${base}-${Math.random().toString(36).slice(2, 6)}`
    if (!(await taken(candidate))) return candidate
  }
  return `${base}-${Date.now().toString(36)}`
}
