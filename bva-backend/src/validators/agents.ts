/** Esquemas de agentes de IA para las empresas: ejecución y tokens de automatización. */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { AGENTS } from 'bva-agents'
import { HttpError } from '../utils/httpError.js'
import type { Body } from '../utils/validate.js'

const bad = (message: string) => new HttpError(400, message)

/**
 * POST /agents/:slug/run — el cuerpo es la entrada del agente. Cada agente declara y revisa sus
 * propios campos (`parseInput` del paquete bva-agents). La API reserva la identidad verificada
 * para los canales autenticados.
 */
export const agentInputSchema = {
  input: ((_value, body) => {
    // Una credencial de ejecución no acredita al contacto. WAHA verifica su propio canal.
    if (Object.hasOwn(body, 'contactoVerificado')) {
      throw bad('El contacto verificado se obtiene del canal de atención autenticado')
    }
    return body
  }) satisfies FieldRule<Body>,
}

/** POST /agent-tokens { name, agents: ['facturas', ...], expiresInDays?: 90 } */
export const newAgentTokenSchema = {
  name: ((value) => {
    if (typeof value !== 'string' || !value.trim() || value.trim().length > 80) {
      throw bad('Indica un nombre de hasta 80 caracteres (por ejemplo, "n8n facturas")')
    }
    return value.trim()
  }) satisfies FieldRule<string>,
  /** Qué códigos puede usar la empresa y el rol lo decide el servicio. */
  agents: ((value) => {
    if (!Array.isArray(value) || value.length === 0 || value.length > AGENTS.length) throw bad('Indica la lista de agentes que podrá ejecutar')
    return [...new Set(value.map(String))]
  }) satisfies FieldRule<string[]>,
  expiresInDays: ((value) => {
    const days = Number(value ?? 90)
    if (!Number.isInteger(days) || days < 1 || days > 365) throw bad('expiresInDays debe ser un entero entre 1 y 365')
    return days
  }) satisfies FieldRule<number>,
}
