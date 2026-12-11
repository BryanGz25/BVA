import type { FieldRule } from '../middlewares/validateRequest.js'
import { OFFERINGS } from '../models/platform.js'
import { HttpError } from '../utils/httpError.js'
import { email, oneOf, optionalText, text, type Body } from '../utils/validate.js'

/** Versión de un documento legal aceptado (p. ej. "2026-11-30"): texto corto, opcional. */
export function legalVersion(value: unknown, label: string): string | null {
  const version = optionalText(value, label, 40) ?? null
  if (version && !/^[\w.-]+$/.test(version)) throw new HttpError(400, `${label}: formato no válido`)
  return version
}

/** Un bot rellena todos los campos, incluido el campo trampa `website`. */
export const isBot = (body: Body) => typeof body.website === 'string' && body.website.trim() !== ''

/** POST /requests (formulario público). */
export const publicRequestSchema = {
  consent: ((value) => {
    if (value !== true) throw new HttpError(400, 'Necesitamos su autorización para responderle')
    return true
  }) satisfies FieldRule<boolean>,
  name: ((value) => text(value, 'Nombre', 120, 2)) satisfies FieldRule<string>,
  email: ((value) => email(value)) satisfies FieldRule<string>,
  phone: ((value) => {
    const phone = optionalText(value, 'Teléfono', 30) ?? null
    if (phone && !/^[\d\s+()-]{6,30}$/.test(phone)) throw new HttpError(400, 'Teléfono: solo números')
    return phone
  }) satisfies FieldRule<string | null>,
  message: ((value) => text(value, 'Mensaje', 2000)) satisfies FieldRule<string>,
  businessType: ((value) => optionalText(value, 'Tipo de negocio', 80) ?? null) satisfies FieldRule<string | null>,
  offering: (value: unknown) => (value === undefined || value === null ? null : oneOf(value, OFFERINGS, 'Tipo de página')),
  /** Página de un cliente desde la que se escribió; sin él, la solicitud es para BVA. */
  tenantSlug: ((value) => (value === undefined || value === null ? null : text(value, 'Negocio', 63))) satisfies FieldRule<string | null>,
  /** `intent: "purchase"` (viene de armar una página) es una solicitud de compra. */
  intent: ((value) => (value === 'purchase' ? 'purchase' : 'contact')) satisfies FieldRule<'purchase' | 'contact'>,
  termsAccepted: ((value) => value === true) satisfies FieldRule<boolean>,
  privacyVersion: ((value) => legalVersion(value, 'Versión de la política')) satisfies FieldRule<string | null>,
  termsVersion: ((value) => legalVersion(value, 'Versión de los términos')) satisfies FieldRule<string | null>,
}
export const publicRequestOptions = {
  skip: isBot,
  check: ({ intent, termsAccepted }: { intent: string; termsAccepted: boolean }) => {
    if (intent === 'purchase' && !termsAccepted) throw new HttpError(400, 'Para contratar debe aceptar los términos y condiciones')
  },
}

/** POST /requests/track { code, email } — un código o correo que no cuadra responde 404, no 400. */
export const trackSchema = {
  code: (value: unknown) => value,
  email: ((value) => (typeof value === 'string' ? value.trim().toLowerCase() : '')) satisfies FieldRule<string>,
}

/** POST /requests/track/messages { code, email, body } — la persona escribe sobre su solicitud. */
export const trackMessageSchema = {
  ...trackSchema,
  body: ((value) => text(value, 'Mensaje', 2000)) satisfies FieldRule<string>,
}
