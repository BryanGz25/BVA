import { optional, type FieldRule, type Validated } from '../middlewares/validateRequest.js'
import { ROLES, USER_AREAS, type UserArea } from '../models/User.js'
import { HttpError } from '../utils/httpError.js'
import { oneOf, text } from '../utils/validate.js'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const fail = (message: string) => new HttpError(400, message)

/** POST /users */
export const newUserSchema = {
  email: ((value) => {
    if (typeof value !== 'string' || !EMAIL.test(value) || value.length > 254) throw fail('Correo no válido')
    return value
  }) satisfies FieldRule<string>,
  fullName: ((value) => {
    if (typeof value !== 'string' || !value.trim() || value.length > 120) throw fail('Indique el nombre completo')
    return value
  }) satisfies FieldRule<string>,
  password: ((value) => {
    if (typeof value !== 'string') throw fail('Indique la contraseña')
    return value
  }) satisfies FieldRule<string>,
  role: ((value) => {
    if (value !== undefined && typeof value !== 'string') throw fail('Rol no válido')
    return value
  }) satisfies FieldRule<string | undefined>,
  area: ((value) => {
    if (value !== undefined && value !== null && typeof value !== 'string') throw fail('Área no válida')
    return (value || null) as UserArea | null
  }) satisfies FieldRule<UserArea | null>,
}

/** PATCH /users/:id: todo es opcional, pero tiene que venir al menos un cambio. */
export const userChangesSchema = {
  fullName: optional((value) => text(value, 'Nombre', 120, 2)),
  role: optional((value) => oneOf(value, ROLES, 'Rol')),
  status: optional((value) => oneOf(value, ['active', 'disabled'] as const, 'Estado')),
  area: optional((value) => (value === null || value === '' ? null : oneOf(value, USER_AREAS, 'Área'))),
}

export function requireChanges(values: Validated<typeof userChangesSchema>): void {
  if (Object.values(values).every((value) => value === undefined)) throw fail('No hay cambios que guardar')
}

/** PATCH /users/:id/role (matriz de permisos): solo el rol; lo demás que venga se ignora. */
export const roleChangeSchema = {
  fullName: () => undefined,
  role: ((value) => {
    if (value === undefined) throw fail('Rol: valor no válido')
    return oneOf(value, ROLES, 'Rol')
  }) satisfies FieldRule<(typeof ROLES)[number]>,
  status: () => undefined,
  area: () => undefined,
}
