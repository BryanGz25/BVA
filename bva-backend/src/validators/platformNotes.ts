/** Esquemas de las notas internas de BVA sobre sus clientes. */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { refId } from '../utils/tenantData.js'
import { text } from '../utils/validate.js'
import { pageSchema, queryId } from './common.js'

const noteBody = ((value) => text(value, 'Nota', 2000)) satisfies FieldRule<string>

/** GET /platform/notes?tenantId=&page= */
export const noteListSchema = { ...pageSchema, tenantId: queryId('Empresa') }
/** POST /platform/notes { tenantId, body } */
export const newNoteSchema = { tenantId: ((value) => refId(value, 'Empresa')) satisfies FieldRule<string>, body: noteBody }
/** PATCH /platform/notes/:id { body } */
export const noteChangesSchema = { body: noteBody }
