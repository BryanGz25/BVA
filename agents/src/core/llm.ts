import type { JsonSchema } from './types.js'

/**
 * Cliente de chat con herramientas en el formato de /chat/completions (estilo OpenAI).
 * DeepSeek usa ese formato, así que basta con cambiar baseUrl y model para usar otro proveedor
 * compatible. La llave solo vive en el servidor: el navegador nunca la recibe.
 */

export type ToolCall = {
  id: string
  type: 'function'
  function: { name: string; arguments: string }
  /**
   * Datos propios del proveedor que hay que devolverle tal cual en el paso siguiente.
   * Gemini pone aquí la firma del razonamiento (`google.thought_signature`) y rechaza con 400 el
   * paso siguiente si no vuelve.
   */
  extra_content?: Record<string, unknown>
}

export type ChatMessage =
  | { role: 'system' | 'user'; content: string }
  /** `reasoning_content`: razonamiento del modo pensamiento; DeepSeek exige reenviarlo cuando hay herramientas. */
  | { role: 'assistant'; content: string | null; tool_calls?: ToolCall[]; reasoning_content?: string }
  | { role: 'tool'; tool_call_id: string; content: string }

export type LlmTool = { type: 'function'; function: { name: string; description: string; parameters: JsonSchema } }

export type LlmUsage = {
  promptTokens: number
  completionTokens: number
  /** Parte de promptTokens que salió de la caché del proveedor (cobra ~1/50 del precio). */
  cacheHitTokens: number
}

export type LlmResponse = {
  message: { content: string | null; tool_calls?: ToolCall[]; reasoning_content?: string }
  usage: LlmUsage
}

export type ChatRequest = {
  messages: ChatMessage[]
  tools: LlmTool[]
  temperature?: number
  /** Se aborta cuando se acaba el tiempo de la ejecución: corta la petición y los reintentos. */
  signal?: AbortSignal
}

export interface LlmClient {
  chat(request: ChatRequest): Promise<LlmResponse>
}

/**
 * Modo pensamiento de DeepSeek (viene encendido por defecto en su API):
 *   - 'disabled': respuestas directas, más baratas y rápidas. Lo recomendado para agentes con herramientas.
 *   - 'enabled': razona antes de responder (más tokens de salida).
 *   - 'omit': no envía el parámetro (para proveedores que no lo conocen).
 */
export type ThinkingMode = 'disabled' | 'enabled' | 'omit'

export type LlmConfig = {
  apiKey: string
  baseUrl?: string
  model?: string
  timeoutMs?: number
  /** Por defecto 'disabled' con DeepSeek y 'omit' con otros proveedores. */
  thinking?: ThinkingMode
  /** Límite de tokens de salida por llamada. */
  maxTokens?: number
  /** Inyectable para pruebas. */
  fetch?: typeof fetch
}

/** Modelo vigente según https://api-docs.deepseek.com/quick_start/pricing (noviembre 2026). */
export const DEFAULT_LLM = Object.freeze({
  baseUrl: 'https://api.deepseek.com',
  model: 'deepseek-flash',
  timeoutMs: 90_000,
  maxTokens: 4_096,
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
const MAX_ATTEMPTS = 3
const OUT_OF_TIME = 'Se acabó el tiempo de la ejecución del agente'

/** Espera que se corta si se aborta la ejecución. */
const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(new LlmError(OUT_OF_TIME))
    const onAbort = () => {
      clearTimeout(timer)
      reject(new LlmError(OUT_OF_TIME))
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal?.addEventListener('abort', onAbort, { once: true })
  })

const isObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === 'object' && !Array.isArray(value))

/**
 * Algunos proveedores devuelven los argumentos como objeto en vez de texto JSON.
 * Se conserva `extra_content` (la firma del razonamiento de Gemini) para devolverlo en el paso siguiente.
 */
export const normalizeCalls = (calls: unknown): ToolCall[] | undefined => {
  if (!Array.isArray(calls) || calls.length === 0) return undefined
  return calls
    .filter((c): c is { id?: unknown; function?: { name?: unknown; arguments?: unknown }; extra_content?: unknown } =>
      Boolean(c && typeof c === 'object'),
    )
    .map((c, i) => ({
      id: typeof c.id === 'string' && c.id ? c.id : `call_${i}`,
      type: 'function' as const,
      function: {
        name: String(c.function?.name ?? ''),
        arguments: typeof c.function?.arguments === 'string' ? c.function.arguments : JSON.stringify(c.function?.arguments ?? {}),
      },
      ...(isObject(c.extra_content) ? { extra_content: c.extra_content } : {}),
    }))
}

export function createLlmClient(config: LlmConfig): LlmClient {
  if (!config.apiKey) throw new LlmError('Falta la llave del proveedor de IA')
  const baseUrl = (config.baseUrl ?? DEFAULT_LLM.baseUrl).replace(/\/+$/, '')
  const model = config.model ?? DEFAULT_LLM.model
  const timeoutMs = config.timeoutMs ?? DEFAULT_LLM.timeoutMs
  const thinking = config.thinking ?? (baseUrl.includes('deepseek.com') ? 'disabled' : 'omit')
  const maxTokens = config.maxTokens ?? DEFAULT_LLM.maxTokens
  const doFetch = config.fetch ?? fetch

  async function send(body: string, signal?: AbortSignal): Promise<Response> {
    if (signal?.aborted) throw new LlmError(OUT_OF_TIME)
    try {
      return await doFetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${config.apiKey}` },
        body,
        // Lo que llegue primero: el tiempo de esta llamada o el tiempo restante de la ejecución.
        signal: signal ? AbortSignal.any([AbortSignal.timeout(timeoutMs), signal]) : AbortSignal.timeout(timeoutMs),
      })
    } catch (error) {
      if (signal?.aborted) throw new LlmError(OUT_OF_TIME)
      const timedOut = error instanceof Error && error.name === 'TimeoutError'
      throw new LlmError(timedOut ? 'El proveedor de IA tardó demasiado en responder' : 'No se pudo contactar al proveedor de IA')
    }
  }

  return {
    async chat({ messages, tools, temperature = 0.2, signal }) {
      const body = JSON.stringify({
        model,
        messages,
        max_tokens: maxTokens,
        ...(thinking === 'omit' ? { temperature } : { thinking: { type: thinking } }),
        ...(thinking === 'disabled' ? { temperature } : {}),
        ...(tools.length ? { tools, tool_choice: 'auto' } : {}),
      })

      // Reintentos con espera creciente ante saturación o fallas temporales (1 s, 3 s).
      let response: Response | undefined
      for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        try {
          response = await send(body, signal)
        } catch (error) {
          if (attempt === MAX_ATTEMPTS || signal?.aborted) throw error
          await wait(attempt === 1 ? 1_000 : 3_000, signal)
          continue
        }
        if (!RETRYABLE.has(response.status) || attempt === MAX_ATTEMPTS) break
        await wait(attempt === 1 ? 1_000 : 3_000, signal)
      }
      if (!response!.ok) {
        const status = response!.status
        const message =
          status === 401 || status === 403
            ? 'La llave del proveedor de IA no es válida'
            : status === 402
              ? 'La cuenta del proveedor de IA no tiene saldo'
              : status === 429
                ? 'El proveedor de IA está saturado; intenta en unos minutos'
                : status === 400
                  ? 'El proveedor de IA rechazó la petición (revisa el modelo configurado)'
                  : `El proveedor de IA respondió con error ${status}`
        throw new LlmError(message, status)
      }

      const data = (await response!.json().catch(() => null)) as {
        choices?: Array<{
          finish_reason?: string | null
          message?: { content?: string | null; tool_calls?: unknown; reasoning_content?: string | null }
        }>
        usage?: {
          prompt_tokens?: number
          completion_tokens?: number
          /** DeepSeek. */
          prompt_cache_hit_tokens?: number
          /** Formato de OpenAI, que usa Gemini. */
          prompt_tokens_details?: { cached_tokens?: number }
        }
      } | null
      if (signal?.aborted) throw new LlmError(OUT_OF_TIME)
      const choice = data?.choices?.[0]
      // Cortada por el límite de tokens de salida: los argumentos quedarían como JSON a medias.
      if (choice?.finish_reason === 'length') {
        throw new LlmError(`La respuesta de la IA quedó truncada: superó el límite de ${maxTokens} tokens de salida por llamada`)
      }
      const message = choice?.message
      if (!message) throw new LlmError('El proveedor de IA devolvió una respuesta vacía')
      return {
        message: {
          content: message.content ?? null,
          tool_calls: normalizeCalls(message.tool_calls),
          ...(message.reasoning_content ? { reasoning_content: message.reasoning_content } : {}),
        },
        usage: {
          promptTokens: data?.usage?.prompt_tokens ?? 0,
          completionTokens: data?.usage?.completion_tokens ?? 0,
          cacheHitTokens: data?.usage?.prompt_cache_hit_tokens ?? data?.usage?.prompt_tokens_details?.cached_tokens ?? 0,
        },
      }
    },
  }
}
