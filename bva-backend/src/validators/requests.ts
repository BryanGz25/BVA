import type { FieldRule } from '../middlewares/validateBody.js'
import { OFFERINGS } from '../models/platform.js'
import { HttpError } from '../utils/httpError.js'
import { email, oneOf, optionalText, text, type Body } from '../utils/validate.js'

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
}
