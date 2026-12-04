/** Esquemas de soporte y gobernanza del super administrador: bajas de cuenta y usuarios de una empresa. */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { DELETION_STATUSES } from '../models/governance.js'
import { oneOf } from '../utils/validate.js'
import { pageSchema, queryOneOf } from './common.js'

/** GET /admin/deletion-requests?status= */
export const deletionListSchema = { ...pageSchema, status: queryOneOf(DELETION_STATUSES, 'Estado') }

/** PATCH /admin/deletion-requests/:id { status } */
export const deletionResolutionSchema = {
  status: ((value) => oneOf(value, ['completed', 'rejected'] as const, 'Estado')) satisfies FieldRule<'completed' | 'rejected'>,
}

/** PATCH /admin/tenants/:id/users/:userId { status } — el soporte solo activa o desactiva. */
export const tenantUserStatusSchema = {
  status: ((value) => oneOf(value, ['active', 'disabled'] as const, 'Estado')) satisfies FieldRule<'active' | 'disabled'>,
}
export const tenantUserStatusOptions = { strict: 'Solo se permite cambiar el estado' }
