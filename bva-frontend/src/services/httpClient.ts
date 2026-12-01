/** Cliente HTTP base: todas las llamadas de red del sitio pasan por aquí. */
export class HttpError extends Error {
  readonly status: number
  /** Mensaje que explica el servidor (`{ error }`), apto para mostrar; null si no envió uno. */
  readonly detail: string | null

  constructor(message: string, status: number, detail: string | null = null) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.detail = detail
  }
}

/** Lee el `{ error }` de una respuesta fallida, sin romper si no es JSON. */
async function errorDetail(response: Response): Promise<string | null> {
  try {
    const body = (await response.json()) as { error?: unknown }
    return typeof body.error === 'string' ? body.error.slice(0, 300) : null
  } catch {
    return null
  }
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
    if (!response.ok) throw new HttpError(`Error HTTP ${response.status}`, response.status, await errorDetail(response))
    const text = await response.text()
    if (!text) return null
    try {
      return JSON.parse(text) as unknown
    } catch {
      return text
    }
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
    if (!response.ok) throw new HttpError(`Error HTTP ${response.status}`, response.status, await errorDetail(response))
    const text = await response.text()
    return text ? (JSON.parse(text) as unknown) : null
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
    if (!response.ok) throw new HttpError(`Error HTTP ${response.status}`, response.status, await errorDetail(response))
    return (await response.json()) as T
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}

type SendOptions = { timeoutMs?: number; credentials?: RequestCredentials }

/** PUT y DELETE: mismo manejo de errores y tiempo límite. Una respuesta vacía (204) devuelve null. */
async function sendJson(method: 'PUT' | 'DELETE', url: string, body: unknown, { timeoutMs = 10000, credentials }: SendOptions = {}): Promise<unknown> {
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
    if (!response.ok) throw new HttpError(`Error HTTP ${response.status}`, response.status, await errorDetail(response))
    const text = await response.text()
    return text ? (JSON.parse(text) as unknown) : null
  } finally {
    clearTimeout(timer)
  }
}

export const putJson = (url: string, body: unknown, options?: SendOptions) => sendJson('PUT', url, body, options)

export const deleteJson = (url: string, options?: SendOptions) => sendJson('DELETE', url, undefined, options)
