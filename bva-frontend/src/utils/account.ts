/** Validaciones de cuenta (las mismas reglas que aplica la API; el servidor tiene la última palabra). */
import { HttpError } from '../services/httpClient'
import { account } from '../content/es'

const { errors } = account

export const PASSWORD_MIN = 8
const PASSWORD_MAX_BYTES = 72
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** «Panadería El Sol» -> "panaderia-el-sol". */
export const slugify = (name: string): string =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, 63)
    .replace(/-+$/, '')

export const isEmail = (value: string) => EMAIL.test(value.trim())

/** Devuelve el problema de una contraseña (y de su repetición, si se da) o null. */
export function passwordProblem(password: string, confirm?: string): string | null {
  if (password.length < PASSWORD_MIN) return errors.password
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) return errors.passwordLong
  if (confirm !== undefined && confirm !== password) return errors.match
  return null
}

export type RegisterValues = {
  companyName: string
  fullName: string
  email: string
  password: string
  terms: boolean
  privacy: boolean
}

/** Primer paso del registro (la empresa): el nombre. El identificador lo crea el servidor. */
export function companyProblem(values: Pick<RegisterValues, 'companyName'>): string | null {
  if (values.companyName.trim().length < 2) return errors.required
  return null
}

export function registerProblem(values: RegisterValues): string | null {
  if (values.companyName.trim().length < 2 || values.fullName.trim().length < 2 || !values.email.trim()) return errors.required
  if (!isEmail(values.email)) return errors.email
  const password = passwordProblem(values.password)
  if (password) return password
  return values.terms && values.privacy ? null : errors.legal
}

/** Mensaje para mostrar cuando falla una llamada: el del servidor, o uno general. */
export function failureMessage(error: unknown): string {
  if (!(error instanceof HttpError)) return errors.network
  if (error.status === 429) return error.detail ?? errors.tooMany
  return error.detail ?? errors.generic
}
