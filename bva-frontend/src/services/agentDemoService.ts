import { getJson, postJson } from './httpClient'
import { API_URL } from './apiBase'

/** Demostración pública de los agentes (/servicios/agentes/demo): sin sesión, con datos ficticios. */
const base = `${API_URL}/public/agent-demo`

export type DemoStatus = { live: boolean }

export type LiveRun = {
  scenario: string
  agent: string
  result: 'ok' | 'revisar'
  output: Record<string, unknown> | null
  reviewReason: string | null
  tools: { name: string; ok: boolean }[]
  steps: number
  durationMs: number
  tokens: number
}

/** ¿Hay IA en vivo disponible ahora? */
export const fetchDemoStatus = (signal?: AbortSignal) => getJson<DemoStatus>(base, { timeoutMs: 6000, signal })

/** Ejecuta el agente real de un caso. Puede tardar; falla si la IA no está disponible. */
export async function runLiveDemo(scenario: string): Promise<LiveRun> {
  const reply = (await postJson(`${base}/run`, { scenario }, { timeoutMs: 70_000 })) as { run: LiveRun }
  return reply.run
}
