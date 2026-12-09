import type { FieldRule } from '../middlewares/validateRequest.js'
import { isResetTokenShape } from '../services/passwordReset.js'
import { HttpError } from '../utils/httpError.js'
import { text } from '../utils/validate.js'

export const INVALID_LINK = 'El enlace no es válido o ya venció. Pida uno nuevo.'

/** Texto sin recortar y con tope; cualquier fallo responde el mismo mensaje. */
const required =
  (max: number, message: string): FieldRule<string> =>
  (value) => {
    if (typeof value !== 'string' || value.length === 0 || value.length > max) throw new HttpError(400, message)
    return value
  }

const LOGIN = 'Indique el correo y la contraseña'
/** POST /auth/login. El negocio es opcional: solo va cuando el correo tiene cuenta en varios y se eligió uno. */
export const loginSchema = {
  tenantSlug: ((value) => {
    if (value === undefined || value === null || value === '') return null
    if (typeof value !== 'string' || value.length > 63) throw new HttpError(400, LOGIN)
    return value
  }) satisfies FieldRule<string | null>,
  email: required(254, LOGIN),
  password: required(200, LOGIN),
  /** Código de la app de autenticación: solo lo usa una cuenta del equipo de BVA con segundo factor. */
  code: ((value) => {
    if (value === undefined || value === null || value === '') return null
    if (typeof value !== 'string' || value.length > 12) throw new HttpError(400, 'Código no válido')
    return value.replace(/\s/g, '')
  }) satisfies FieldRule<string | null>,
}

/** Se recorta y se pasa a minúsculas antes de buscar. */
const lookup =
  (max: number): FieldRule<string> =>
  (value) => {
    const clean = typeof value === 'string' ? value.trim().toLowerCase().slice(0, max) : ''
    if (!clean) throw new HttpError(400, 'Indique su correo')
    return clean
  }
/** POST /auth/forgot */
export const forgotSchema = { email: lookup(254) }

/** POST /auth/reset. La política de la contraseña la aplica el modelo, después de revisar el enlace. */
export const resetSchema = {
  token: ((value) => {
    if (!isResetTokenShape(value)) throw new HttpError(400, INVALID_LINK)
    return value as string
  }) satisfies FieldRule<string>,
  password: (value: unknown) => value,
}

/** PATCH /auth/me */
export const profileSchema = { fullName: ((value) => text(value, 'Nombre', 120, 2)) satisfies FieldRule<string> }

const ADMIN_LOGIN = 'Indique el correo y la contraseña'
/** POST /admin/auth/login */
export const adminLoginSchema = {
  email: required(254, ADMIN_LOGIN),
  password: required(200, ADMIN_LOGIN),
  /** Código de la app de autenticación: solo si la cuenta tiene segundo factor. */
  code: ((value) => {
    if (value === undefined || value === null || value === '') return null
    if (typeof value !== 'string' || value.length > 12) throw new HttpError(400, 'Código no válido')
    return value.replace(/\s/g, '')
  }) satisfies FieldRule<string | null>,
}

/** POST /auth/password { currentPassword, newPassword } — la actual se compara con la guardada; la nueva pasa por la política del modelo. */
export const passwordChangeSchema = {
  currentPassword: (value: unknown) => value,
  newPassword: (value: unknown) => value,
}
export const passwordChangeOptions = {
  check: ({ currentPassword, newPassword }: { currentPassword: unknown; newPassword: unknown }) => {
    if (newPassword === currentPassword) throw new HttpError(400, 'La contraseña nueva debe ser distinta de la actual')
  },
}
