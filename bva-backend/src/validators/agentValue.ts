/** Consultas del valor de los agentes (paso 6). */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { HttpError } from '../utils/httpError.js'
import { queryText } from '../utils/validate.js'
import { queryOneOf } from './common.js'

/** Mes AAAA-MM (opcional: sin él, el mes en curso). */
const month = ((value) => {
  const raw = queryText(value, 7)
  if (raw === undefined) return undefined
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(raw)) throw new HttpError(400, 'Mes no válido: use AAAA-MM')
  return raw
}) satisfies FieldRule<string | undefined>

/** GET /agents/value?month=AAAA-MM — la empresa sale de la sesión, nunca de la consulta. */
export const agentValueSchema = { month }

/** GET /admin/agents/value?month=&platform=include&test=include — por defecto sin BVA ni empresas de prueba. */
export const adminAgentValueSchema = {
  month,
  platform: queryOneOf(['include', 'exclude'] as const, 'Empresa BVA'),
  test: queryOneOf(['include', 'exclude'] as const, 'Empresas de prueba'),
}
