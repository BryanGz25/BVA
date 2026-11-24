import { AGENTS, createLlmClient, type LlmClient } from 'bva-agents'
import { config } from '../config/env.js'
import { Agent } from '../models/index.js'

let client: LlmClient | null = null
let override: LlmClient | null = null

/** Cliente de IA con la configuración del entorno, o null si falta la llave. */
export function getLlmClient(): LlmClient | null {
  if (override) return override
  if (!config.agents.apiKey) return null
  client ??= createLlmClient({
    apiKey: config.agents.apiKey,
    baseUrl: config.agents.baseUrl,
    model: config.agents.model,
    thinking: config.agents.thinking,
  })
  return client
}

/** Solo para pruebas: reemplaza el proveedor de IA por uno simulado (null para volver al real). */
export function setLlmClientForTests(llm: LlmClient | null): void {
  override = llm
}

/**
 * Crea en la tabla `agents` los agentes del paquete que falten. No toca los existentes,
 * así no se pisan precios ni el estado que haya cambiado el superadmin.
 */
export async function syncAgentCatalog(): Promise<void> {
  for (const agent of AGENTS) {
    await Agent.findOrCreate({ where: { code: agent.code }, defaults: { code: agent.code, name: agent.name } })
  }
}
