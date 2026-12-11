/** Esquema de la marca que la empresa edita desde su panel. */
import { partial, type FieldRule } from '../middlewares/validateRequest.js'
import { oneOf, optionalUrl } from '../utils/validate.js'
import { DECOR_MODES, type DecorMode } from '../config/decor.js'
import { hexColor, someChange } from './common.js'

/** PATCH /tenant/branding { primaryColor?, logoUrl?, decor? } — el logo es https (vacío = sin logo). */
export const brandingSchema = partial({
  primaryColor: ((value) => hexColor(value)) satisfies FieldRule<string>,
  logoUrl: ((value) => optionalUrl(value, 'Logo', { httpsOnly: true }) ?? null) satisfies FieldRule<string | null>,
  decor: ((value) => oneOf(value, DECOR_MODES, 'Decoración')) satisfies FieldRule<DecorMode>,
})
export const brandingOptions = { check: someChange }
