/** Filtros de la bitácora de ejecuciones de agentes (empresa y super administrador). */
import { optional, type FieldRule } from '../middlewares/validateRequest.js'
import { AGENT_RUN_RESULTS } from '../models/agents.js'
import { HttpError } from '../utils/httpError.js'
import { boolean, oneOf, queryText } from '../utils/validate.js'
import { queryId } from './common.js'
import { AGENT_ACTIONS, SUPPLIER_INVOICE_STATUSES } from '../models/agentWork.js'
import { phoneValue } from '../utils/tenantData.js'

const bad = (message: string) => new HttpError(400, message)
const pattern =
  (shape: RegExp, message: string): FieldRule<string | undefined> =>
  (value) => {
    if (value === undefined) return undefined
    if (typeof value !== 'string' || !shape.test(value)) throw bad(message)
    return value
  }

/** GET /agent-runs?agent=facturas&result=revisar&limit=50&before=123 */
export const runListSchema = {
  agent: ((value) => queryText(value, 40)) satisfies FieldRule<string | undefined>,
  result: ((value) => (typeof value === 'string' ? oneOf(value, AGENT_RUN_RESULTS, 'Resultado') : undefined)) satisfies FieldRule<
    (typeof AGENT_RUN_RESULTS)[number] | undefined
  >,
  before: pattern(/^\d{1,19}$/, 'Parámetro before no válido'),
  limit: ((value) => Math.min(Math.max(Number(queryText(value, 3)) || 50, 1), 100)) satisfies FieldRule<number>,
}

/** GET /agent-runs/reliability?days=30 — cómo terminaron las ejecuciones (1 a 365 días). */
export const reliabilitySchema = {
  days: ((value) => {
    const raw = pattern(/^\d{1,3}$/, 'Días no válidos')(value, {})
    return Math.min(Math.max(Number(raw) || 30, 1), 365)
  }) satisfies FieldRule<number>,
}

/** GET /admin/agent-runs?tenantId=&agent=&result=&before=&limit= — vista global de soporte. */
export const adminRunListSchema = {
  ...runListSchema,
  tenantId: queryId('Empresa'),
  agent: pattern(/^[a-z]{1,40}$/, 'Agente no válido'),
  limit: ((value) => {
    const raw = pattern(/^\d{1,3}$/, 'Límite no válido')(value, {})
    return Math.min(Math.max(Number(raw) || 50, 1), 100)
  }) satisfies FieldRule<number>,
}

/** POST /agent-runs/:id/actions { action, item?, phone? } — acción real con el resultado. */
export const runActionSchema = {
  action: ((value) => oneOf(value, AGENT_ACTIONS, 'Acción')) satisfies FieldRule<(typeof AGENT_ACTIONS)[number]>,
  item: pattern(/^\d{1,3}$/, 'Elemento no válido'),
  phone: ((value) => phoneValue(value) ?? undefined) satisfies FieldRule<string | undefined>,
}

/** GET /supplier-invoices?status= */
export const supplierInvoiceListSchema = {
  status: ((value) => (typeof value === 'string' && value ? oneOf(value, SUPPLIER_INVOICE_STATUSES, 'Estado') : undefined)) satisfies FieldRule<
    (typeof SUPPLIER_INVOICE_STATUSES)[number] | undefined
  >,
}

/** PATCH /supplier-invoices/:id { status } — aprobar o rechazar una factura registrada. */
export const supplierInvoiceReviewSchema = {
  status: ((value) => oneOf(value, ['approved', 'rejected'] as const, 'Estado')) satisfies FieldRule<'approved' | 'rejected'>,
}

/** PATCH /agent-schedules/:code { enabled?, autoSend? } — encender o apagar el trabajo automático. */
export const agentScheduleSchema = {
  enabled: optional((value) => boolean(value, 'Trabajo automático')),
  autoSend: optional((value) => boolean(value, 'Envío automático por WhatsApp')),
}

/** POST /agent-follow-ups/:id/outcome { outcome } — la persona anota lo que respondió el cliente. */
export const followUpOutcomeSchema = {
  outcome: ((value) => oneOf(value, ['yes', 'no'] as const, 'Respuesta')) satisfies FieldRule<'yes' | 'no'>,
}

/** POST /supplier-invoices/xml { xml } — el texto del XML de Hacienda (hasta 90 000 caracteres). */
export const supplierXmlSchema = {
  xml: ((value) => {
    if (typeof value !== 'string' || !value.trim().startsWith('<')) throw bad('Adjunte el archivo XML de la factura')
    if (value.length > 90_000) throw bad('El XML es demasiado grande')
    return value
  }) satisfies FieldRule<string>,
}
