/** Esquemas de la bandeja de solicitudes de clientes (super administrador). */
import { partial, type FieldRule } from '../middlewares/validateRequest.js'
import { REQUEST_STATUSES, REQUEST_TYPES } from '../models/platform.js'
import { optionalRefId } from '../utils/tenantData.js'
import { oneOf, text } from '../utils/validate.js'
import { pageSchema, queryId, queryOneOf, queryString, someChange } from './common.js'

/** GET /admin/requests?type=&status=&tenantId=&q=&page= */
export const requestListSchema = {
  ...pageSchema,
  type: queryOneOf(REQUEST_TYPES, 'Tipo'),
  status: queryOneOf(REQUEST_STATUSES, 'Estado'),
  tenantId: queryId('Empresa'),
  q: queryString(),
}

/** PATCH /admin/requests/:id { status?, assignedTo? } — assignedTo null quita el responsable. */
export const requestChangesSchema = partial({
  status: ((value) => oneOf(value, REQUEST_STATUSES, 'Estado')) satisfies FieldRule<(typeof REQUEST_STATUSES)[number]>,
  assignedTo: ((value) => optionalRefId(value === null ? null : String(value), 'Responsable') ?? null) satisfies FieldRule<string | null>,
})
export const requestChangesOptions = { check: someChange }

/** POST /admin/requests/:id/notes { body } */
export const requestNoteSchema = { body: ((value) => text(value, 'Nota', 2000)) satisfies FieldRule<string> }
