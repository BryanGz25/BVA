/** Esquemas del equipo de BVA: administradores, roles, contraseña propia y segundo factor. */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { ADMIN_ROLES, ADMIN_STATUSES, type AdminRole } from '../models/SuperAdmin.js'
import { HttpError } from '../utils/httpError.js'
import { email, oneOf, text } from '../utils/validate.js'
import { someChange } from './common.js'

const bad = (message: string) => new HttpError(400, message)
const role: FieldRule<AdminRole> = (value) => oneOf(value, ADMIN_ROLES, 'Rol')

/** Código de 6 dígitos de la app de autenticación (se aceptan espacios). */
export const totpCodeRule: FieldRule<string> = (value) => {
  const code = typeof value === 'string' ? value.replace(/\s/g, '') : ''
  if (!/^\d{6}$/.test(code)) throw bad('Escriba el código de 6 dígitos de su app de autenticación')
  return code
}

/** Contraseña tal cual (la política de largo la aplica el modelo). */
const password = (label: string): FieldRule<string> => (value) => {
  if (typeof value !== 'string' || value.length === 0 || value.length > 200) throw bad(`${label}: requerida`)
  return value
}

/** POST /admin/team { email, fullName, adminRole, password } — la contraseña es temporal. */
export const newTeamMemberSchema = {
  email: ((value) => email(value)) satisfies FieldRule<string>,
  fullName: ((value) => text(value, 'Nombre', 120)) satisfies FieldRule<string>,
  adminRole: role,
  password: password('Contraseña temporal'),
}

/** PATCH /admin/team/:id { adminRole?, status? } */
export const teamMemberChangesSchema = {
  adminRole: ((value) => (value === undefined ? undefined : role(value, {}))) satisfies FieldRule<AdminRole | undefined>,
  status: ((value) => (value === undefined ? undefined : oneOf(value, ADMIN_STATUSES, 'Estado'))) satisfies FieldRule<(typeof ADMIN_STATUSES)[number] | undefined>,
}
export const teamMemberChangesOptions = { check: someChange }

/** POST /admin/auth/password { currentPassword, newPassword } */
export const adminPasswordSchema = {
  currentPassword: password('Contraseña actual'),
  newPassword: password('Contraseña nueva'),
}
export const adminPasswordOptions = {
  check: ({ currentPassword, newPassword }: { currentPassword: unknown; newPassword: unknown }) => {
    if (newPassword === currentPassword) throw bad('La contraseña nueva debe ser distinta de la actual')
  },
}

/** POST /admin/auth/2fa/enable y /disable { code } */
export const totpSchema = { code: totpCodeRule }
