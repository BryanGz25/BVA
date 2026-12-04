/** Filtros de la bitácora de ejecuciones de agentes (empresa y super administrador). */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { AGENT_RUN_RESULTS } from '../models/agents.js'
import { HttpError } from '../utils/httpError.js'
import { oneOf, queryText } from '../utils/validate.js'
import { queryId } from './common.js'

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
