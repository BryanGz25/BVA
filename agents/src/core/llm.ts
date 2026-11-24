import type { JsonSchema } from './types.js'

/**
 * Cliente de chat con herramientas en el formato de /chat/completions (estilo OpenAI).
 * DeepSeek usa ese formato, así que basta con cambiar baseUrl y model para usar otro proveedor
 * compatible. La llave solo vive en el servidor: el navegador nunca la recibe.
 */

export type ToolCall = { id: string; type: 'function'; function: { name: string; arguments: string } }

export type ChatMessage =
  | { role: 'system' | 'user'; content: string }
  | { role: 'assistant'; content: string | null; tool_calls?: ToolCall[] }
  | { role: 'tool'; tool_call_id: string; content: string }

export type LlmTool = { type: 'function'; function: { name: string; description: string; parameters: JsonSchema } }

export type LlmUsage = { promptTokens: number; completionTokens: number }

export type LlmResponse = {
  message: { content: string | null; tool_calls?: ToolCall[] }
  usage: LlmUsage
}

export type ChatRequest = { messages: ChatMessage[]; tools: LlmTool[]; temperature?: number }

export interface LlmClient {
  chat(request: ChatRequest): Promise<LlmResponse>
}

export type LlmConfig = {
  apiKey: string
  baseUrl?: string
  model?: string
  timeoutMs?: number
  /** Inyectable para pruebas. */
  fetch?: typeof fetch
}

export const DEFAULT_LLM = Object.freeze({
  baseUrl: 'https://api.deepseek.com',
  model: 'deepseek-chat',
  timeoutMs: 60_000,
})

/** Falla del proveedor. El mensaje es seguro para mostrar; nunca incluye la llave. */
export class LlmError extends Error {
  readonly status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.name = 'LlmError'
    this.status = status
  }
}

const RETRYABLE = new Set([429, 500, 502, 503, 504])
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export function createLlmClient(config: LlmConfig): LlmClient {
  if (!config.apiKey) throw new LlmError('Falta la llave del proveedor de IA')
  const baseUrl = (config.baseUrl ?? DEFAULT_LLM.baseUrl).replace(/\/+$/, '')
  const model = config.model ?? DEFAULT_LLM.model
  const timeoutMs = config.timeoutMs ?? DEFAULT_LLM.timeoutMs
  const doFetch = config.fetch ?? fetch

  async function send(body: string): Promise<Response> {
    try {
      return await doFetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${config.apiKey}` },
        body,
        signal: AbortSignal.timeout(timeoutMs),
      })
    } catch (error) {
      const timedOut = error instanceof Error && error.name === 'TimeoutError'
      throw new LlmError(timedOut ? 'El proveedor de IA tardó demasiado en responder' : 'No se pudo contactar al proveedor de IA')
    }
  }

  return {
    async chat({ messages, tools, temperature = 0.2 }) {
      const body = JSON.stringify({
        model,
        messages,
        temperature,
        ...(tools.length ? { tools, tool_choice: 'auto' } : {}),
      })

      let response = await send(body)
      // Un solo reintento ante saturación o fallas temporales del proveedor.
      if (RETRYABLE.has(response.status)) {
        await wait(1_000)
        response = await send(body)
      }
      if (!response.ok) {
        const message =
          response.status === 401 || response.status === 403
            ? 'La llave del proveedor de IA no es válida'
            : response.status === 402
              ? 'La cuenta del proveedor de IA no tiene saldo'
              : response.status === 429
                ? 'El proveedor de IA está saturado; intenta en unos minutos'
                : `El proveedor de IA respondió con error ${response.status}`
        throw new LlmError(message, response.status)
      }

      const data = (await response.json().catch(() => null)) as {
        choices?: Array<{ message?: { content?: string | null; tool_calls?: ToolCall[] } }>
        usage?: { prompt_tokens?: number; completion_tokens?: number }
      } | null
      const message = data?.choices?.[0]?.message
      if (!message) throw new LlmError('El proveedor de IA devolvió una respuesta vacía')
      return {
        message: { content: message.content ?? null, tool_calls: message.tool_calls?.length ? message.tool_calls : undefined },
        usage: { promptTokens: data?.usage?.prompt_tokens ?? 0, completionTokens: data?.usage?.completion_tokens ?? 0 },
      }
    },
  }
}
