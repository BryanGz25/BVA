/** Esquemas de visitas (público) y de correos a los clientes (super administrador). */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { BROADCAST_PURPOSES } from '../models/analytics.js'
import { TENANT_INDUSTRIES, TENANT_STATUSES } from '../models/Tenant.js'
import { ROLES } from '../models/User.js'
import { HttpError } from '../utils/httpError.js'
import { oneOf, text } from '../utils/validate.js'
import { objectValue } from './common.js'

const bad = (message: string) => new HttpError(400, message)

/* ───────── Visitas ───────── */

/** Rutas privadas: ahí no se cuentan visitas. */
const PRIVATE = /^\/(admin|panel|mi-negocio|ingresar|registro|recuperar|restablecer|seguimiento)(\/|$)/

/**
 * La ruta de la página, sin consulta ni ancla, en minúsculas. Solo letras, números, guiones y
 * barras: así no se guarda un correo o un token que alguien haya puesto en la URL.
 */
export const visitPath: FieldRule<string> = (value) => {
  if (typeof value !== 'string') throw bad('Página: valor no válido')
  const path = value.split(/[?#]/)[0].trim().toLowerCase().replace(/\/+$/, '') || '/'
  if (path.length > 120 || !/^\/[a-z0-9\-/]*$/.test(path)) throw bad('Página: valor no válido')
  return path
}

/** POST /visits { path } */
export const visitSchema = { path: visitPath }
export const isPrivatePath = (path: string) => PRIVATE.test(path)

/* ───────── Correos a los clientes ───────── */

export const SUBSCRIPTION_PLANS = ['starter', 'growth', 'pro'] as const
const MAX_TENANTS = 200

function listOf<T extends string>(value: unknown, allowed: readonly T[], label: string, fallback: T[]): T[] {
  if (value === undefined || value === null) return fallback
  if (!Array.isArray(value) || value.length > allowed.length) throw bad(`${label}: valor no válido`)
  return [...new Set(value.map((v) => oneOf(v, allowed, label)))]
}

export type Audience = {
  tenantStatuses: (typeof TENANT_STATUSES)[number][]
  industries: (typeof TENANT_INDUSTRIES)[number][]
  plans: (typeof SUBSCRIPTION_PLANS)[number][]
  tenantIds: string[]
  roles: (typeof ROLES)[number][]
}

/**
 * A quién va: empresas por estado, rubro, plan o una lista de ids, y qué personas de cada una
 * (por defecto, los dueños: los socios). Una lista vacía significa «todas».
 */
export const audience: FieldRule<Audience> = (value) => {
  const raw = objectValue(value ?? {}, 'Destinatarios: valor no válido')
  const ids = raw.tenantIds ?? []
  if (!Array.isArray(ids) || ids.length > MAX_TENANTS) throw bad('Empresas: valor no válido')
  const tenantIds = [...new Set(ids.map(String))]
  if (tenantIds.some((id) => !/^[1-9]\d{0,17}$/.test(id))) throw bad('Empresas: identificador no válido')
  const roles = listOf(raw.roles, ROLES, 'Personas', ['owner'])
  if (!roles.length) throw bad('Elija a qué personas de cada empresa')
  return {
    tenantStatuses: listOf(raw.tenantStatuses, TENANT_STATUSES, 'Estado', ['active', 'trial']),
    industries: listOf(raw.industries, TENANT_INDUSTRIES, 'Rubro', []),
    plans: listOf(raw.plans, SUBSCRIPTION_PLANS, 'Plan', []),
    tenantIds,
    roles,
  }
}

/** POST /admin/emails/preview { audience, purpose } */
export const broadcastPreviewSchema = {
  audience,
  purpose: ((value) => oneOf(value ?? 'service', BROADCAST_PURPOSES, 'Tipo de correo')) satisfies FieldRule<(typeof BROADCAST_PURPOSES)[number]>,
}

/** POST /admin/emails { audience, purpose, subject, body } */
export const broadcastSchema = {
  ...broadcastPreviewSchema,
  subject: ((value) => text(value, 'Asunto', 150, 3)) satisfies FieldRule<string>,
  body: ((value) => text(value, 'Mensaje', 8000, 10)) satisfies FieldRule<string>,
}
