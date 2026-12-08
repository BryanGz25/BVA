/** Esquemas de las respuestas automáticas de WhatsApp (WAHA). */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { HttpError } from '../utils/httpError.js'
import { WAHA_PURPOSES, type WahaPurpose } from '../models/waha.js'
import { boolean, oneOf, text } from '../utils/validate.js'
import { pageSchema, queryOneOf } from './common.js'

/** POST /waha/rules y PATCH /waha/rules/:id { contains, reply } */
export const wahaRuleSchema = {
  contains: ((value) => text(value, 'Palabra o frase clave', 200)) satisfies FieldRule<string>,
  reply: ((value) => text(value, 'Respuesta fija', 1200)) satisfies FieldRule<string>,
}

/** Vistas de la bandeja: por atender (el bot no respondió y nadie lo marcó), atendidos o todos. */
export const WAHA_INBOX_VIEWS = ['attend', 'handled', 'all'] as const
export type WahaInboxView = (typeof WAHA_INBOX_VIEWS)[number]

/** GET /waha/messages?view=attend&page= (sin view: por atender) */
export const wahaMessageListSchema = {
  ...pageSchema,
  view: ((value, query) => queryOneOf(WAHA_INBOX_VIEWS, 'Vista')(value, query) ?? 'attend') satisfies FieldRule<WahaInboxView>,
}

/** PATCH /waha/messages/:id { handled: true | false } */
export const wahaHandledSchema = {
  handled: ((value) => {
    if (typeof value !== 'boolean') throw new HttpError(400, 'Atendido: debe ser verdadero o falso')
    return value
  }) satisfies FieldRule<boolean>,
}

const purpose = (value: unknown) => oneOf(value, WAHA_PURPOSES, 'Función del bot')

/** PATCH /waha/connection { purpose } — la empresa elige qué hace su bot. */
export const wahaPurposeSchema = {
  purpose: purpose satisfies FieldRule<WahaPurpose>,
}

/** PUT /admin/tenants/:id/whatsapp { enabled?, monthlyPrice?, purpose? } — decisión de BVA, sin IVA. */
export const adminWhatsappSchema = {
  enabled: ((value) => (value === undefined ? undefined : boolean(value, 'Servicio activo'))) satisfies FieldRule<boolean | undefined>,
  monthlyPrice: ((value) => {
    if (value === undefined) return undefined
    const price = Number(value)
    if (typeof value === 'boolean' || !Number.isFinite(price) || price < 0 || price > 1_000_000) throw new HttpError(400, 'Mensualidad no válida')
    return price.toFixed(2)
  }) satisfies FieldRule<string | undefined>,
  purpose: ((value) => (value === undefined ? undefined : purpose(value))) satisfies FieldRule<WahaPurpose | undefined>,
}
