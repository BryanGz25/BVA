/** Esquemas del super administrador para empresas: alta, cambios y módulos. */
import { partial, type FieldRule } from '../middlewares/validateRequest.js'
import { MODULE_CATALOG, isModuleKey, type ModuleKey } from '../config/modules.js'
import { TENANT_INDUSTRIES, TENANT_STATUSES } from '../models/Tenant.js'
import { HttpError } from '../utils/httpError.js'
import { boolean, email, oneOf, optionalUrl, text } from '../utils/validate.js'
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
  status: ((value) => oneOf(value, TENANT_STATUSES, 'Estado')) satisfies FieldRule<(typeof TENANT_STATUSES)[number]>,
})
export const tenantChangesOptions = { check: someChange }

/** GET /admin/tenants?q=&status=&page= */
export const tenantListSchema = { ...pageSchema, q: queryString(), status: queryOneOf(TENANT_STATUSES, 'Estado') }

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
