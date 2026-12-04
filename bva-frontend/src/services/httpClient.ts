import { httpErrors } from '../content/es'

/** Cliente HTTP base: todas las llamadas de red del sitio pasan por aquí. */

/** El servidor respondió 401: la sesión abierta (si la hay) debe cerrarse. */
export const UNAUTHORIZED_EVENT = 'bva:sesion-no-autorizada'

export const SUBSCRIPTION_INACTIVE_EVENT = 'bva:suscripcion-inactiva'

export class HttpError extends Error {
  readonly status: number
  /** Mensaje que explica el servidor (`{ error }`), apto para mostrar; null si no envió uno. */
  readonly code: string | null
  readonly detail: string | null

  constructor(
    message: string,
    status: number,
    detail: string | null = null,
    code: string | null = null,
  ) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.detail = status === 429 ? httpErrors.tooMany : detail
    this.code = code
    if (status === 402 && code === 'subscription_inactive' && typeof window !== 'undefined')
      window.dispatchEvent(new Event(SUBSCRIPTION_INACTIVE_EVENT))
  }
}

/** Lee el `{ error }` de una respuesta fallida, sin romper si no es JSON. */
async function errorDetail(
  response: Response,
): Promise<{ detail: string | null; code: string | null }> {
  try {
    const body = (await response.json()) as { error?: unknown; code?: unknown }
    return {
      detail: typeof body.error === 'string' ? body.error.slice(0, 300) : null,
      code: typeof body.code === 'string' ? body.code : null,
    }
  } catch {
    return { detail: null, code: null }
  }
}

/** Cuerpo de una respuesta correcta: null si viene vacío, texto si no es JSON. */
async function readBody(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}

/** Error de una respuesta fallida. Un 401 avisa aquí, en un solo lugar, a la sesión abierta. */
async function failure(response: Response): Promise<HttpError> {
  if (response.status === 401 && typeof window !== 'undefined')
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
  const { detail, code } = await errorDetail(response)
  return new HttpError(`Error HTTP ${response.status}`, response.status, detail, code)
}

/**
 * Envía JSON por POST con tiempo límite.
 */
export async function postJson(
  url: string,
  body: unknown,
  { timeoutMs = 10000, credentials }: { timeoutMs?: number; credentials?: RequestCredentials } = {},
): Promise<unknown> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, {
      method: 'POST',
      credentials,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    if (!response.ok) throw await failure(response)
    return await readBody(response)
  } finally {
    clearTimeout(timer)
  }
}

/** Envía JSON por PATCH (cambios parciales). Mismo manejo de errores y tiempo límite que postJson. */
export async function patchJson(
  url: string,
  body: unknown,
  { timeoutMs = 10000, credentials }: { timeoutMs?: number; credentials?: RequestCredentials } = {},
): Promise<unknown> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, {
      method: 'PATCH',
      credentials,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    if (!response.ok) throw await failure(response)
    return await readBody(response)
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Pide JSON por GET con tiempo límite.
 */
export async function getJson<T>(
  url: string,
  {
    timeoutMs = 10000,
    signal,
    credentials,
  }: { timeoutMs?: number; signal?: AbortSignal; credentials?: RequestCredentials } = {},
): Promise<T> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  const onAbort = () => controller.abort()
  signal?.addEventListener('abort', onAbort)
  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      credentials,
      signal: controller.signal,
    })
    if (!response.ok) throw await failure(response)
    return (await response.json()) as T
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}

/** Descarga un archivo (Blob) por GET, con el mismo manejo de errores y tiempo límite. */
export async function getBlob(
  url: string,
  { timeoutMs = 30000, credentials }: { timeoutMs?: number; credentials?: RequestCredentials } = {},
): Promise<Blob> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, { credentials, signal: controller.signal })
    if (!response.ok) throw await failure(response)
    return await response.blob()
  } finally {
    clearTimeout(timer)
  }
}

type SendOptions = { timeoutMs?: number; credentials?: RequestCredentials }

/** PUT y DELETE: mismo manejo de errores y tiempo límite. Una respuesta vacía (204) devuelve null. */
async function sendJson(
  method: 'PUT' | 'DELETE',
  url: string,
  body: unknown,
  { timeoutMs = 10000, credentials }: SendOptions = {},
): Promise<unknown> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, {
      method,
      credentials,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    })
    if (!response.ok) throw await failure(response)
    const text = await response.text()
    return text ? (JSON.parse(text) as unknown) : null
  } finally {
    clearTimeout(timer)
  }
}

export const putJson = (url: string, body: unknown, options?: SendOptions) =>
  sendJson('PUT', url, body, options)

export const deleteJson = (url: string, options?: SendOptions) =>
  sendJson('DELETE', url, undefined, options)
