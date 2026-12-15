import { AGENTS, createLlmClient, tierOf, type LlmClient } from 'bva-agents'
import { config } from '../config/env.js'
import { Agent } from '../models/index.js'

/** Un cliente por modelo: los agentes del mismo nivel lo comparten. */
const clients = new Map<string, LlmClient>()
let override: LlmClient | null = null

/** Modelo que usa un agente según su nivel (ligero, estándar o avanzado). Sin código, el estándar. */
export const modelFor = (agentCode?: string | null): string => config.agents.models[tierOf(agentCode)]

/** Cliente de IA para un agente, con el modelo de su nivel; null si falta la llave. */
export function getLlmClient(agentCode?: string | null): LlmClient | null {
  if (override) return override
  if (!config.agents.apiKey) return null
  const model = modelFor(agentCode)
  let client = clients.get(model)
  if (!client) {
    client = createLlmClient({
      apiKey: config.agents.apiKey,
      baseUrl: config.agents.baseUrl,
      model,
      thinking: config.agents.thinking,
      reasoningEffort: config.agents.reasoningEffort,
    })
    clients.set(model, client)
  }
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
