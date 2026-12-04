/** Esquemas del seguimiento de solicitudes dentro del panel de la empresa. */
import { partial, type FieldRule } from '../middlewares/validateRequest.js'
import { REQUEST_STATUSES } from '../models/platform.js'
import { optionalRefId } from '../utils/tenantData.js'
import { oneOf, text } from '../utils/validate.js'
import { someChange } from './common.js'

/** PATCH /tenant/requests/:id { status?, assignedTo?: id | null } */
export const tenantRequestChangesSchema = partial({
  status: ((value) => oneOf(value, REQUEST_STATUSES, 'Estado')) satisfies FieldRule<(typeof REQUEST_STATUSES)[number]>,
  assignedTo: ((value) => optionalRefId(value === null ? null : String(value), 'Responsable') ?? null) satisfies FieldRule<string | null>,
})
export const tenantRequestChangesOptions = { check: someChange }

/** POST /tenant/requests/:id/notes { body } — nota interna de la empresa. */
export const tenantRequestNoteSchema = { body: ((value) => text(value, 'Nota', 2000)) satisfies FieldRule<string> }
