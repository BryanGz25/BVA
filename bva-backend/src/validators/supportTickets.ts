/** Esquemas de los tickets de soporte: los que abre una empresa y la bandeja de BVA. */
import { partial, type FieldRule } from '../middlewares/validateRequest.js'
import { TICKET_CATEGORIES, TICKET_PRIORITIES, TICKET_STATUSES, type TicketPriority, type TicketStatus } from '../models/support.js'
import { HttpError } from '../utils/httpError.js'
import { optionalRefId } from '../utils/tenantData.js'
import { boolean, oneOf, text } from '../utils/validate.js'
import { pageSchema, queryId, queryOneOf, queryString, someChange } from './common.js'

const body = ((value) => text(value, 'Mensaje', 5000)) satisfies FieldRule<string>

/* ── Panel de la empresa ── */

/** GET /tenant/support/tickets?status=&page= */
export const tenantTicketListSchema = { ...pageSchema, status: queryOneOf(TICKET_STATUSES, 'Estado') }

/** POST /tenant/support/tickets { subject, category, priority?, body } — la empresa no marca «urgente». */
export const newTicketSchema = {
  subject: ((value) => text(value, 'Asunto', 160, 3)) satisfies FieldRule<string>,
  category: ((value) => oneOf(value, TICKET_CATEGORIES, 'Tema')) satisfies FieldRule<(typeof TICKET_CATEGORIES)[number]>,
  priority: ((value) => (value === undefined ? 'normal' : oneOf(value, ['low', 'normal', 'high'] as const, 'Prioridad'))) satisfies FieldRule<TicketPriority>,
  body,
}

/** POST /tenant/support/tickets/:id/messages { body } */
export const tenantReplySchema = { body }

/** PATCH /tenant/support/tickets/:id { status: 'resolved' } — la empresa solo puede darlo por resuelto. */
export const tenantTicketChangesSchema = {
  status: ((value) => oneOf(value, ['resolved'] as const, 'Estado')) satisfies FieldRule<'resolved'>,
}

/* ── Bandeja de BVA ── */

/** GET /admin/support/tickets?status=&priority=&tenantId=&assignedTo=me|none|<id>&q=&page= */
export const adminTicketListSchema = {
  ...pageSchema,
  status: queryOneOf([...TICKET_STATUSES, 'active'] as const, 'Estado'),
  priority: queryOneOf(TICKET_PRIORITIES, 'Prioridad'),
  tenantId: queryId('Empresa'),
  assignedTo: ((value, query) => {
    const raw = queryString(20)(value, query)
    if (raw === undefined || raw === 'me' || raw === 'none') return raw
    return queryId('Responsable')(raw, query)
  }) satisfies FieldRule<string | undefined>,
  q: queryString(80),
}

/** PATCH /admin/support/tickets/:id { status?, priority?, assignedTo? } — assignedTo null lo deja sin asignar. */
export const adminTicketChangesSchema = partial({
  status: ((value) => oneOf(value, TICKET_STATUSES, 'Estado')) satisfies FieldRule<TicketStatus>,
  priority: ((value) => oneOf(value, TICKET_PRIORITIES, 'Prioridad')) satisfies FieldRule<TicketPriority>,
  assignedTo: ((value) => optionalRefId(value === null ? null : String(value), 'Responsable') ?? null) satisfies FieldRule<string | null>,
})
export const adminTicketChangesOptions = { check: someChange }

/** POST /admin/support/tickets/:id/messages { body, internal?, status? } — status cambia el estado al responder. */
export const adminReplySchema = {
  body,
  internal: ((value) => (value === undefined ? false : boolean(value, 'Nota interna'))) satisfies FieldRule<boolean>,
  status: ((value) => (value === undefined ? undefined : oneOf(value, ['open', 'pending', 'resolved'] as const, 'Estado'))) satisfies FieldRule<
    'open' | 'pending' | 'resolved' | undefined
  >,
}
export const adminReplyOptions = {
  check: (values: { internal: boolean; status?: string }) => {
    if (values.internal && values.status) throw new HttpError(400, 'Una nota interna no cambia el estado del ticket')
  },
}
