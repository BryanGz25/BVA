/** Esquemas de campañas y promociones (super administrador). */
import { partial, type FieldRule } from '../middlewares/validateRequest.js'
import { CAMPAIGN_KINDS, CAMPAIGN_STATUSES } from '../models/platform.js'
import { optionalRefId } from '../utils/tenantData.js'
import { dateValue, integer, oneOf, optionalText, optionalUrl, text } from '../utils/validate.js'
import { pageSchema, queryId, queryOneOf, someChange } from './common.js'

const required = {
  kind: ((value) => oneOf(value, CAMPAIGN_KINDS, 'Tipo')) satisfies FieldRule<(typeof CAMPAIGN_KINDS)[number]>,
  title: ((value) => text(value, 'Título', 150)) satisfies FieldRule<string>,
  startsAt: ((value) => dateValue(value, 'Inicio')) satisfies FieldRule<Date>,
  endsAt: ((value) => dateValue(value, 'Fin')) satisfies FieldRule<Date>,
}
const extras = partial({
  description: ((value) => optionalText(value, 'Descripción', 1000) ?? null) satisfies FieldRule<string | null>,
  discountPercent: ((value) => (value === null ? null : integer(value, 'Descuento', 1, 100))) satisfies FieldRule<number | null>,
  imageUrl: ((value) => optionalUrl(value, 'Imagen', { httpsOnly: true }) ?? null) satisfies FieldRule<string | null>,
  ctaLabel: ((value) => optionalText(value, 'Texto del botón', 60) ?? null) satisfies FieldRule<string | null>,
  // Solo http(s): una dirección "javascript:" en el botón sería XSS en la página del cliente.
  ctaUrl: ((value) => optionalUrl(value, 'Enlace del botón') ?? null) satisfies FieldRule<string | null>,
  status: ((value) => oneOf(value, CAMPAIGN_STATUSES, 'Estado')) satisfies FieldRule<(typeof CAMPAIGN_STATUSES)[number]>,
  /** Empresa a la que va dirigida; null = todas. Que exista lo revisa el controlador. */
  tenantId: ((value) => optionalRefId(value === null ? null : String(value), 'Empresa') ?? null) satisfies FieldRule<string | null>,
})

/** POST /admin/campaigns — tipo, título y fechas son obligatorios. */
export const newCampaignSchema = { ...required, ...extras }
/** PATCH /admin/campaigns/:id */
export const campaignChangesSchema = { ...partial(required), ...extras }
export const campaignChangesOptions = { check: someChange }

/** GET /admin/campaigns?kind=&status=&tenantId=&page= */
export const campaignListSchema = {
  ...pageSchema,
  kind: queryOneOf(CAMPAIGN_KINDS, 'Tipo'),
  status: queryOneOf(CAMPAIGN_STATUSES, 'Estado'),
  tenantId: queryId('Empresa'),
}
