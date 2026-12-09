import type { FieldRule } from '../middlewares/validateRequest.js'
import { isResetTokenShape } from '../services/passwordReset.js'
import { isRecoveryCodeShape } from '../utils/recoveryCodes.js'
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
export const adminLoginSchema = { email: required(254, ADMIN_LOGIN), password: required(200, ADMIN_LOGIN) }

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

/* ───────────── Segundo factor ───────────── */

const CODE_MESSAGE = 'Indique el código de 6 dígitos'
/** Código de la app o del correo (6 dígitos). Sin espacios. */
const sixDigits = ((value) => {
  const clean = typeof value === 'string' ? value.replace(/\s/g, '') : ''
  if (!/^\d{6}$/.test(clean)) throw new HttpError(400, CODE_MESSAGE)
  return clean
}) satisfies FieldRule<string>

/** Código de la app (6 dígitos) o un código de recuperación (XXXX-XXXX). */
const appOrRecovery = ((value) => {
  const clean = typeof value === 'string' ? value.trim().toUpperCase() : ''
  if (!/^\d{6}$/.test(clean) && !isRecoveryCodeShape(clean)) throw new HttpError(400, CODE_MESSAGE)
  return clean
}) satisfies FieldRule<string>

/** POST /admin/auth/mfa, /admin/auth/mfa/confirm: código de la app o de recuperación. */
export const mfaCodeSchema = { code: appOrRecovery }

/** POST /auth/google/verify: el código que llega al correo. */
export const emailCodeSchema = { code: sixDigits }

const TENANT_SLUG = 'Elija una empresa de la lista'
/** POST /auth/google/choose: el identificador (slug) de la empresa elegida. */
export const googleChooseSchema = {
  tenantSlug: ((value) => {
    if (typeof value !== 'string' || !/^[a-z0-9][a-z0-9-]{0,62}$/.test(value)) throw new HttpError(400, TENANT_SLUG)
    return value
  }) satisfies FieldRule<string>,
}

/** POST /admin/auth/mfa/recovery-codes: contraseña y código de la app para generar códigos nuevos. */
export const recoveryRegenerationSchema = {
  password: required(200, 'Indique su contraseña'),
  code: sixDigits,
}

/** GET /auth/google/callback: lo que Google devuelve en la URL. Lo que no sea texto se descarta. */
const queryText = (value: unknown) => (typeof value === 'string' ? value : undefined)
export const googleCallbackSchema = {
  code: queryText,
  state: queryText,
  error: queryText,
}
