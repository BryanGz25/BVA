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
  /**
   * Momento (ms desde epoch) en que vence la ejecución. Si la espera antes de un reintento no
   * cabe en lo que queda, no se espera: se entrega de una vez el error real del proveedor.
   */
  deadline?: number
}

/** Proveedor (solo el host, nunca la URL completa ni la llave) y modelo, para la bitácora. */
export type LlmInfo = { provider: string; model: string }

export interface LlmClient {
  chat(request: ChatRequest): Promise<LlmResponse>
  /** Opcional: los clientes simulados de las pruebas no lo traen. */
  readonly info?: LlmInfo
}

/**
 * Esfuerzo de razonamiento (`reasoning_effort` del formato OpenAI). Lo aceptan Gemini (minimal, low,
 * medium, high; en Gemini 3 no se puede apagar) y DeepSeek (low, high, max). Sin valor no se envía
 * y cada proveedor usa su nivel por defecto.
 */
export const REASONING_EFFORTS = ['none', 'minimal', 'low', 'medium', 'high', 'max'] as const
export type ReasoningEffort = (typeof REASONING_EFFORTS)[number]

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
  /** Si viene, se envía como `reasoning_effort`. Sin valor, no se envía (comportamiento de siempre). */
  reasoningEffort?: ReasoningEffort
  /** Esperas antes de cada reintento ante saturación o falla temporal. Por defecto 2 s, 6 s y 15 s. */
  retryDelaysMs?: readonly number[]
  /** Tope de la espera que pide el proveedor con Retry-After. Por defecto 20 s. */
  maxRetryAfterMs?: number
  /** Inyectable para pruebas. */
  fetch?: typeof fetch
}

/** Modelo vigente según https://api-docs.deepseek.com/quick_start/pricing (noviembre 2026). */
export const DEFAULT_LLM = Object.freeze({
  baseUrl: 'https://api.deepseek.com',
  model: 'deepseek-flash',
  timeoutMs: 90_000,
  maxTokens: 4_096,
  retryDelaysMs: Object.freeze([2_000, 6_000, 15_000]),
  maxRetryAfterMs: 20_000,
})

/** Falla del proveedor. El mensaje es seguro para mostrar; nunca incluye la llave ni la petición. */
export class LlmError extends Error {
  readonly status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.name = 'LlmError'
    this.status = status
  }
}

const RETRYABLE = new Set([429, 500, 502, 503, 504])
const OUT_OF_TIME = 'Se acabó el tiempo de la ejecución del agente'
const MAX_PROVIDER_DETAIL = 200

/** Lo que pase por una llave (sk-…, AIza…, Bearer …) se tapa antes de guardar un mensaje del proveedor. */
const redact = (text: string) =>
  text
    .replace(/\b(sk|pk|rk)-[A-Za-z0-9_-]{8,}/g, '[llave]')
    .replace(/\bAIza[0-9A-Za-z_-]{20,}/g, '[llave]')
    .replace(/Bearer\s+\S+/gi, 'Bearer [llave]')

/**
 * Motivo que da el proveedor en el cuerpo de su RESPUESTA de error: `{ error: { message, code } }`
 * (formato OpenAI y DeepSeek) o `[{ error: {...} }]` (Gemini). Solo el mensaje y el código, sin
 * saltos de línea ni caracteres de control, recortado. Nunca se toca el cuerpo de la petición.
 */
export function providerErrorDetail(raw: string): string | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  const root = Array.isArray(parsed) ? parsed[0] : parsed
  const error = root && typeof root === 'object' ? (root as { error?: unknown }).error : undefined
  if (!error || typeof error !== 'object') return typeof error === 'string' ? clean(error) : null
  const { message, code, status, type } = error as Record<string, unknown>
  const label = [code, status ?? type].filter((v) => typeof v === 'string' || typeof v === 'number').map(String)
  const text = typeof message === 'string' ? message : ''
  const detail = [label.join(' '), text].filter(Boolean).join(': ')
  return detail ? clean(detail) : null
}

const clean = (text: string) => {
  const flat = redact(text).replace(/[\p{Cc}\p{Cf}]+/gu, ' ').replace(/\s+/g, ' ').trim()
  return flat.length > MAX_PROVIDER_DETAIL ? `${flat.slice(0, MAX_PROVIDER_DETAIL - 1)}…` : flat
}

/** Mensaje por código HTTP: distingue petición rechazada, llave, saldo, modelo y saturación. */
function statusMessage(status: number): string {
  if (status === 400) return 'El proveedor de IA rechazó la petición'
  if (status === 401 || status === 403) return 'La llave del proveedor de IA no es válida o no tiene permiso'
  if (status === 402) return 'La cuenta del proveedor de IA no tiene saldo'
  if (status === 404) return 'El proveedor de IA no encontró el modelo configurado'
  if (status === 429) return 'El proveedor de IA está saturado o se agotó la cuota; intenta en unos minutos'
  if (status >= 500) return 'El proveedor de IA tuvo una falla temporal'
  return 'El proveedor de IA respondió con un error'
}

/** Espera pedida en Retry-After (segundos o fecha HTTP), o null si no viene o no se entiende. */
export function retryAfterMs(header: string | null, now = Date.now()): number | null {
  if (!header) return null
  const value = header.trim()
  if (/^\d+(\.\d+)?$/.test(value)) return Math.round(Number(value) * 1_000)
  const at = Date.parse(value)
  return Number.isNaN(at) ? null : Math.max(0, at - now)
}

/** ±20 % al azar, para que varias ejecuciones saturadas no reintenten todas al mismo tiempo. */
const jitter = (ms: number) => Math.round(ms * (0.8 + Math.random() * 0.4))

/** Host del proveedor, sin ruta, usuario ni consulta (la llave nunca va en la URL, pero por si acaso). */
export function providerHost(baseUrl: string): string {
  try {
    return new URL(baseUrl).host
  } catch {
    return 'desconocido'
  }
}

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
  const reasoningEffort = config.reasoningEffort
  const delays = config.retryDelaysMs ?? DEFAULT_LLM.retryDelaysMs
  const maxRetryAfterMs = config.maxRetryAfterMs ?? DEFAULT_LLM.maxRetryAfterMs
  const doFetch = config.fetch ?? fetch
  const info: LlmInfo = Object.freeze({ provider: providerHost(baseUrl), model })

  /** Espera antes del reintento n.º `retry` (0, 1, 2…), o null si no cabe en el tiempo que queda. */
  const nextDelay = (retry: number, response: Response | null, deadline?: number): number | null => {
    const asked = response ? retryAfterMs(response.headers.get('retry-after')) : null
    const delay = asked !== null ? Math.min(asked, maxRetryAfterMs) : jitter(delays[retry]!)
    // Esperar y reintentar sin tiempo para la respuesta solo cambiaría el motivo real por «se acabó el tiempo».
    if (deadline !== undefined && Date.now() + delay >= deadline) return null
    return delay
  }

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
    info,
    async chat({ messages, tools, temperature = 0.2, signal, deadline }) {
      const body = JSON.stringify({
        model,
        messages,
        max_tokens: maxTokens,
        ...(thinking === 'omit' ? { temperature } : { thinking: { type: thinking } }),
        ...(thinking === 'disabled' ? { temperature } : {}),
        ...(reasoningEffort ? { reasoning_effort: reasoningEffort } : {}),
        ...(tools.length ? { tools, tool_choice: 'auto' } : {}),
      })

      // Reintentos ante saturación o fallas temporales: Retry-After si viene; si no, 2 s, 6 s y 15 s.
      let response: Response | undefined
      for (let retry = 0; ; retry++) {
        const last = retry >= delays.length
        try {
          response = await send(body, signal)
        } catch (error) {
          if (last || signal?.aborted) throw error
          const delay = nextDelay(retry, null, deadline)
          if (delay === null) throw error
          await wait(delay, signal)
          continue
        }
        if (!RETRYABLE.has(response.status) || last) break
        const delay = nextDelay(retry, response, deadline)
        if (delay === null) break
        await response.body?.cancel().catch(() => undefined)
        await wait(delay, signal)
      }
      if (!response!.ok) {
        const status = response!.status
        // Solo el cuerpo de la RESPUESTA del proveedor (su motivo), nunca la petición.
        const detail = providerErrorDetail(await response!.text().catch(() => ''))
        throw new LlmError(`${statusMessage(status)} (HTTP ${status}${detail ? `: ${detail}` : ''})`, status)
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
