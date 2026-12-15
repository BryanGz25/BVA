/** Esquemas del super administrador para empresas: alta, cambios y módulos. */
import { partial, type FieldRule } from '../middlewares/validateRequest.js'
import { MODULE_CATALOG, isModuleKey, type ModuleKey } from '../config/modules.js'
import { TENANT_INDUSTRIES, TENANT_STATUSES } from '../models/Tenant.js'
import { HttpError } from '../utils/httpError.js'
import { boolean, email, oneOf, optionalText, optionalUrl, text } from '../utils/validate.js'
import { hexColor, objectValue, pageSchema, queryOneOf, queryString, someChange } from './common.js'

const bad = (message: string) => new HttpError(400, message)

/** Identificador de URL de la empresa. Si está reservado lo decide el servicio (la empresa puede conservar el suyo). */
const slug: FieldRule<string> = (value) => {
  const slugText = text(value, 'Identificador', 63)
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slugText)) throw bad('Identificador: use minúsculas, números y guiones')
  return slugText
}
const tenantFields = {
  slug,
  name: ((value) => text(value, 'Nombre', 150)) satisfies FieldRule<string>,
  industry: ((value) => oneOf(value, TENANT_INDUSTRIES, 'Rubro')) satisfies FieldRule<(typeof TENANT_INDUSTRIES)[number]>,
  primaryColor: ((value) => hexColor(value)) satisfies FieldRule<string>,
  logoUrl: ((value) => optionalUrl(value, 'Logo', { httpsOnly: true }) ?? null) satisfies FieldRule<string | null>,
}

/** Datos legales y de cobro: todos opcionales; vacío los borra. */
const legalFields = {
  legalName: ((value) => optionalText(value, 'Razón social', 150) ?? null) satisfies FieldRule<string | null>,
  legalId: ((value) => {
    const id = optionalText(value, 'Cédula', 30) ?? null
    if (id && !/^[\d-]{9,20}$/.test(id)) throw bad('Cédula: solo números y guiones')
    return id
  }) satisfies FieldRule<string | null>,
  phone: ((value) => {
    const phone = optionalText(value, 'Teléfono', 30) ?? null
    if (phone && !/^[\d\s+()-]{6,30}$/.test(phone)) throw bad('Teléfono: solo números')
    return phone
  }) satisfies FieldRule<string | null>,
  billingEmail: ((value) => (value === null || value === '' ? null : email(value, 'Correo de cobro'))) satisfies FieldRule<string | null>,
  address: ((value) => optionalText(value, 'Dirección', 300) ?? null) satisfies FieldRule<string | null>,
  statusReason: ((value) => optionalText(value, 'Motivo', 300) ?? null) satisfies FieldRule<string | null>,
}

/** Dueño opcional que se crea con la empresa. La contraseña la revisa la política del modelo. */
const owner: FieldRule<{ email: string; fullName: string; password: unknown } | null> = (value) => {
  if (!value || typeof value !== 'object') return null
  const data = value as Record<string, unknown>
  return { email: email(data.email, 'Correo del dueño'), fullName: text(data.fullName, 'Nombre del dueño', 120), password: data.password }
}

/** POST /admin/tenants { slug, name, industry?, primaryColor?, logoUrl?, owner? } */
export const newTenantSchema = {
  slug: tenantFields.slug,
  name: tenantFields.name,
  industry: ((value) => (value === undefined ? 'other' : tenantFields.industry(value))) satisfies FieldRule<(typeof TENANT_INDUSTRIES)[number]>,
  primaryColor: ((value) => (value === undefined ? '#2F5BFF' : hexColor(value))) satisfies FieldRule<string>,
  logoUrl: tenantFields.logoUrl,
  owner,
}

/** PATCH /admin/tenants/:id { slug?, name?, industry?, primaryColor?, logoUrl?, status? } */
export const tenantChangesSchema = partial({
  ...tenantFields,
  ...legalFields,
  status: ((value) => oneOf(value, TENANT_STATUSES, 'Estado')) satisfies FieldRule<(typeof TENANT_STATUSES)[number]>,
  /** Empresa de prueba: se puede excluir de las cifras de la plataforma. */
  isTest: ((value) => boolean(value, 'Empresa de prueba')) satisfies FieldRule<boolean>,
})
export const tenantChangesOptions = { check: someChange }

/** GET /admin/tenants?q=&status=&page= */
export const TENANT_SORTS = ['recent', 'oldest', 'name'] as const

/** GET /admin/tenants?q=&status=&industry=&plan=&billing=&sort=&page= */
export const tenantListSchema = {
  ...pageSchema,
  q: queryString(),
  status: queryOneOf(TENANT_STATUSES, 'Estado'),
  industry: queryOneOf(TENANT_INDUSTRIES, 'Rubro'),
  plan: queryOneOf(['starter', 'growth', 'pro', 'none'] as const, 'Plan'),
  billing: queryOneOf(['grace', 'expired', 'pending'] as const, 'Cobro'),
  sort: queryOneOf(TENANT_SORTS, 'Orden'),
}

/** PUT /admin/tenants/:id/modules { modules: { crm: true, … } } — lo que no se menciona no cambia. */
export const tenantModulesSchema = {
  modules: ((value) => {
    const wanted = Object.entries(objectValue(value, 'Indique los módulos'))
    if (wanted.length === 0 || wanted.length > MODULE_CATALOG.length) throw bad('Indique los módulos')
    return wanted.map(([key, enabled]) => {
      if (!isModuleKey(key)) throw bad(`Módulo desconocido: ${key.slice(0, 40)}`)
      return [key, boolean(enabled, `Módulo ${key}`)] as [ModuleKey, boolean]
    })
  }) satisfies FieldRule<[ModuleKey, boolean][]>,
}

/** Máximo de empresas por acción en lote (una página completa de la lista). */
export const BULK_MAX = 100

/** POST /admin/tenants/bulk-status { ids, status, statusReason? } — mismo estado para varias empresas. */
export const bulkStatusSchema = {
  ids: ((value) => {
    if (!Array.isArray(value) || value.length === 0 || value.length > BULK_MAX) throw bad(`Empresas: elija de 1 a ${BULK_MAX}`)
    const ids = [...new Set(value.map(String))]
    if (ids.some((id) => !/^[1-9]\d{0,17}$/.test(id))) throw bad('Empresas: identificador no válido')
    return ids
  }) satisfies FieldRule<string[]>,
  status: ((value) => oneOf(value, TENANT_STATUSES, 'Estado')) satisfies FieldRule<(typeof TENANT_STATUSES)[number]>,
  statusReason: legalFields.statusReason,
}
