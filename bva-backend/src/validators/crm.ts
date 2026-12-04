/** Esquemas del CRM: clientes, prospectos y conversión de solicitudes. */
import { optional, partial, type FieldRule } from '../middlewares/validateRequest.js'
import { moneyValue, optionalEmail, optionalRefId, phoneValue } from '../utils/tenantData.js'
import { boolean, oneOf, optionalText, text } from '../utils/validate.js'
import { listSchema, queryString } from './common.js'

export const CUSTOMER_SOURCES = ['web', 'whatsapp', 'referral', 'walk_in', 'other'] as const
export const CUSTOMER_STATES = ['active', 'inactive'] as const
export const LEAD_STATUSES = ['new', 'contacted', 'qualified', 'won', 'lost'] as const
export const LEAD_SOURCES = ['web', 'whatsapp', 'facebook', 'instagram', 'referral', 'other'] as const

const notes: FieldRule<string | null | undefined> = (value) => optionalText(value, 'Notas', 2000)
const fullName: FieldRule<string> = (value) => text(value, 'Nombre', 150)
const contactEmail: FieldRule<string | null | undefined> = (value) => optionalEmail(value)
const contactPhone: FieldRule<string | null | undefined> = (value) => phoneValue(value)

/** POST /crm/customers */
export const newCustomerSchema = {
  fullName,
  email: contactEmail,
  phone: contactPhone,
  source: optional((value) => oneOf(value, CUSTOMER_SOURCES, 'Origen')),
  notes,
  isActive: optional((value) => boolean(value, 'Activo')),
}
/** PATCH /crm/customers/:id */
export const customerChangesSchema = partial(newCustomerSchema)
/** GET /crm/customers */
export const customerListSchema = listSchema(CUSTOMER_STATES)
/** GET /customers/lookup?q= */
export const lookupSchema = { q: queryString(80) }

/** POST /crm/leads */
export const newLeadSchema = {
  fullName,
  email: contactEmail,
  phone: contactPhone,
  source: optional((value) => oneOf(value, LEAD_SOURCES, 'Origen')),
  status: optional((value) => oneOf(value, LEAD_STATUSES, 'Estado')),
  estimatedValue: ((value) =>
    value === undefined ? undefined : value === null || value === '' ? null : moneyValue(value, 'Valor estimado')) satisfies FieldRule<string | null | undefined>,
  notes,
  assignedTo: ((value) => optionalRefId(value, 'Responsable')) satisfies FieldRule<string | null | undefined>,
}
/** PATCH /crm/leads/:id */
export const leadChangesSchema = partial(newLeadSchema)
/** GET /crm/leads */
export const leadListSchema = listSchema(LEAD_STATUSES)

/** POST /crm/requests/:id/convert */
export const convertRequestSchema = {
  as: ((value) => oneOf(value, ['customer', 'lead'] as const, 'Convertir en')) satisfies FieldRule<'customer' | 'lead'>,
}
