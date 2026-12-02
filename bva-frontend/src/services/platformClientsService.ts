import { postJson } from './httpClient'
import { API_URL } from './apiBase'
export type ClientRun = {
  result: 'ok' | 'revisar' | 'error'
  output: {
    resumen: string
    clientes: { empresa: string; riesgo: string; motivo: string; accion: string }[]
  } | null
  reviewReason: string | null
  error: string | null
}
export const runPlatformClients = async (dias: number) =>
  (
    (await postJson(
      `${API_URL}/platform/agents/clients/run`,
      { dias },
      { credentials: 'include', timeoutMs: 120000 },
    )) as { run: ClientRun }
  ).run
