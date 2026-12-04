/** Esquemas de las publicaciones en redes sociales (módulo de campañas). */
import { partial, type FieldRule } from '../middlewares/validateRequest.js'
import { SOCIAL_NETWORKS, SOCIAL_STATUSES } from '../models/social.js'
import { HttpError } from '../utils/httpError.js'
import { dateValue, oneOf, optionalText, optionalUrl, text } from '../utils/validate.js'
import { listSchema, someChange } from './common.js'

const required = {
  network: ((value) => oneOf(value, SOCIAL_NETWORKS, 'Red social')) satisfies FieldRule<(typeof SOCIAL_NETWORKS)[number]>,
  title: ((value) => text(value, 'Título', 120)) satisfies FieldRule<string>,
  body: ((value) => text(value, 'Texto', 3000)) satisfies FieldRule<string>,
}
const mediaUrl = partial({
  mediaUrl: ((value) => optionalUrl(value, 'Imagen o video', { httpsOnly: true }) ?? null) satisfies FieldRule<string | null>,
})

/** POST /social-posts { network, title, body, mediaUrl? } — nace como borrador. */
export const newPostSchema = { ...required, ...mediaUrl }
/** PATCH /social-posts/:id — cambiar el contenido devuelve la publicación a borrador. */
export const postChangesSchema = { ...partial(required), ...mediaUrl }
export const postChangesOptions = { check: someChange }

/** GET /social-posts?status=&from=&to=&q= — con fechas, es el calendario. */
export const postListSchema = listSchema(SOCIAL_STATUSES)

/** POST /social-posts/:id/approve { decision?: approve | reject, scheduledFor?, note? } */
export const postReviewSchema = {
  decision: ((value) => (value === undefined ? 'approve' : oneOf(value, ['approve', 'reject'] as const, 'Decisión'))) satisfies FieldRule<
    'approve' | 'reject'
  >,
  note: ((value) => optionalText(value, 'Nota', 500) ?? null) satisfies FieldRule<string | null>,
  scheduledFor: ((value) => {
    if (value === undefined || value === null || value === '') return null
    const date = dateValue(value, 'Programar para')
    if (date.getTime() <= Date.now()) throw new HttpError(400, 'Programar para: elija una fecha futura')
    return date
  }) satisfies FieldRule<Date | null>,
}
