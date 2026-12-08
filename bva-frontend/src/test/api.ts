import { vi } from 'vitest'

export type MockResponse = { status?: number; body?: unknown }
export type Call = { method: string; url: string; body: unknown }

/**
 * Sustituye `fetch` por un servidor de mentira. `route` recibe el método y la URL y devuelve la
 * respuesta (o nada, que se toma como 200 sin cuerpo). Devuelve las llamadas hechas, para comprobarlas.
 */
export function mockApi(route: (method: string, url: string, body: unknown) => MockResponse | undefined) {
  const calls: Call[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: unknown, init?: RequestInit) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      const url = String(input)
      const body = typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined
      calls.push({ method, url, body })
      const answer = route(method, url, body) ?? {}
      const payload = answer.body === undefined ? null : JSON.stringify(answer.body)
      return new Response(payload, { status: answer.status ?? 200 })
    }),
  )
  return {
    calls,
    /** Llamadas con ese método cuya URL contiene el texto. */
    to: (method: string, part: string) => calls.filter((c) => c.method === method && c.url.includes(part)),
  }
}
