/** Esquema de la marca que la empresa edita desde su panel. */
import { partial, type FieldRule } from '../middlewares/validateRequest.js'
import { optionalUrl } from '../utils/validate.js'
import { hexColor, someChange } from './common.js'

/** PATCH /tenant/branding { primaryColor?, logoUrl? } — el logo es https (vacío = sin logo). */
export const brandingSchema = partial({
  primaryColor: ((value) => hexColor(value)) satisfies FieldRule<string>,
  logoUrl: ((value) => optionalUrl(value, 'Logo', { httpsOnly: true }) ?? null) satisfies FieldRule<string | null>,
})
export const brandingOptions = { check: someChange }
