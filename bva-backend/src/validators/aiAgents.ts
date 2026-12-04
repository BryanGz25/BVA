/** Esquemas de los agentes de IA configurados por el super administrador. */
import { partial, type FieldRule } from '../middlewares/validateRequest.js'
import { AGENT_PROVIDERS, AGENT_STATUSES } from '../models/platform.js'
import { HttpError } from '../utils/httpError.js'
import { optionalRefId } from '../utils/tenantData.js'
import { oneOf, optionalText, optionalUrl, text } from '../utils/validate.js'
import { pageSchema, queryId, queryOneOf, someChange } from './common.js'

const CREDENTIAL_REF = /^[A-Za-z0-9_.-]{1,80}$/

const required = {
  name: ((value) => text(value, 'Nombre', 120)) satisfies FieldRule<string>,
  provider: ((value) => oneOf(value, AGENT_PROVIDERS, 'Proveedor')) satisfies FieldRule<(typeof AGENT_PROVIDERS)[number]>,
  systemPrompt: ((value) => text(value, 'Instrucciones del agente', 8000)) satisfies FieldRule<string>,
}
const extras = partial({
  description: ((value) => optionalText(value, 'Descripción', 500) ?? null) satisfies FieldRule<string | null>,
  model: ((value) => optionalText(value, 'Modelo', 80) ?? null) satisfies FieldRule<string | null>,
  // El webhook (p. ej. n8n) debe ser https: el servidor nunca llama a direcciones sin cifrar.
  webhookUrl: ((value) => optionalUrl(value, 'Webhook', { httpsOnly: true }) ?? null) satisfies FieldRule<string | null>,
  credentialRef: ((value) => {
    const ref = optionalText(value, 'Referencia de credencial', 80)
    if (ref && !CREDENTIAL_REF.test(ref)) throw new HttpError(400, 'Referencia de credencial: solo letras, números, punto, guion y guion bajo')
    return ref ?? null
  }) satisfies FieldRule<string | null>,
  status: ((value) => oneOf(value, AGENT_STATUSES, 'Estado')) satisfies FieldRule<(typeof AGENT_STATUSES)[number]>,
  tenantId: ((value) => optionalRefId(value === null ? null : String(value), 'Empresa') ?? null) satisfies FieldRule<string | null>,
})

/** POST /admin/ai-agents — nombre, proveedor e instrucciones son obligatorios. */
export const newAiAgentSchema = { ...required, ...extras }
/** PATCH /admin/ai-agents/:id */
export const aiAgentChangesSchema = { ...partial(required), ...extras }
export const aiAgentChangesOptions = { check: someChange }

/** GET /admin/ai-agents?status=&tenantId=&page= */
export const aiAgentListSchema = { ...pageSchema, status: queryOneOf(AGENT_STATUSES, 'Estado'), tenantId: queryId('Empresa') }
