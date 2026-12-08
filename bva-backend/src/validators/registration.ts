/** Esquema del alta pública de una empresa (RF-02). */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { TENANT_INDUSTRIES } from '../models/Tenant.js'
import { HttpError } from '../utils/httpError.js'
import { email, oneOf, text } from '../utils/validate.js'

const bad = (message: string) => new HttpError(400, message)

/** Versión de un documento legal: texto corto con letras, números, punto, guion o guion bajo. */
const legalVersion =
  (label: string): FieldRule<string> =>
  (value) => {
    const version = text(value, label, 40)
    if (!/^[\w.-]+$/.test(version)) throw bad(`${label}: formato no válido`)
    return version
  }

/**
 * POST /tenants/register { companyName, slug?, sector, fullName, email, password, termsAccepted,
 * privacyAccepted, termsVersion, privacyVersion, marketingAccepted? }. La contraseña pasa por la
 * política del modelo; si el identificador está libre lo decide el controlador.
 */
export const registrationSchema = {
  accepted: ((_value, body) => {
    if (body.termsAccepted !== true || body.privacyAccepted !== true) throw bad('Para crear la cuenta debe aceptar los términos y la política de privacidad')
    return true
  }) satisfies FieldRule<true>,
  termsVersion: legalVersion('Versión de los términos'),
  privacyVersion: legalVersion('Versión de la política'),
  companyName: ((value) => text(value, 'Nombre de la empresa', 150, 2)) satisfies FieldRule<string>,
  /** Opcional: si no viene, el servidor lo crea a partir del nombre (ya no se pide en el registro). */
  slug: ((value) => {
    if (value === undefined || value === null || value === '') return null
    const slug = text(value, 'Identificador', 63, 3).toLowerCase()
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw bad('Identificador: use minúsculas, números y guiones')
    return slug
  }) satisfies FieldRule<string | null>,
  sector: ((value) => oneOf(value, TENANT_INDUSTRIES, 'Sector')) satisfies FieldRule<(typeof TENANT_INDUSTRIES)[number]>,
  fullName: ((value) => text(value, 'Nombre', 120, 2)) satisfies FieldRule<string>,
  email: ((value) => email(value)) satisfies FieldRule<string>,
  password: (value: unknown) => value,
  /** undefined = no respondió (no se guarda constancia); true/false = su decisión. */
  marketingAccepted: ((value) => (value === undefined ? undefined : value === true)) satisfies FieldRule<boolean | undefined>,
}
