/** Cliente HTTP base: todas las llamadas de red del sitio pasan por aquí. */
export class HttpError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'HttpError'
    this.status = status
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
    if (!response.ok) throw new HttpError(`Error HTTP ${response.status}`, response.status)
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
    if (!response.ok) throw new HttpError(`Error HTTP ${response.status}`, response.status)
    return (await response.json()) as T
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}
