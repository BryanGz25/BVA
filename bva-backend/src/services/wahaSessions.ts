import type { WahaConfig } from '../config/waha.js'
import { HttpError } from '../utils/httpError.js'

/** Estados de una sesión según WAHA. */
export const WAHA_STATES = ['STOPPED', 'STARTING', 'SCAN_QR_CODE', 'WORKING', 'FAILED'] as const
export type WahaState = (typeof WAHA_STATES)[number]

/** Estado en vivo de un número: `missing` = WAHA no tiene la sesión; `unreachable` = WAHA no responde. */
export type WahaLive = { state: WahaState | 'missing' | 'unreachable'; phone: string | null; name: string | null }

type Api = NonNullable<WahaConfig['api']>

const UNREACHABLE: WahaLive = Object.freeze({ state: 'unreachable', phone: null, name: null })
const down = () => new HttpError(503, 'El servicio de WhatsApp no responde. Inténtelo de nuevo en unos minutos.')

/** «50688887777@c.us» → «+50688887777». Otro formato no se muestra. */
export function phoneOf(id: unknown): string | null {
  const digits = typeof id === 'string' ? /^(\d{6,15})(?::\d+)?@/.exec(id)?.[1] : undefined
  return digits ? `+${digits}` : null
}

/**
 * Administra las sesiones (números) en WAHA: crear y arrancar, leer el estado, pedir el QR y
 * cerrar. Solo la API de BVA habla con WAHA, por la red interna y con su clave.
 */
export function createWahaSessions(api: Api, request: typeof fetch = fetch) {
  const call = (path: string, method = 'GET', body?: unknown) =>
    request(new URL(path, api.baseUrl), {
      method,
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Api-Key': api.apiKey },
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    })
  const path = (session: string, rest = '') => `/api/sessions/${encodeURIComponent(session)}${rest}`

  async function status(session: string): Promise<WahaLive> {
    let response: Response
    try {
      response = await call(path(session))
    } catch {
      return UNREACHABLE
    }
    if (response.status === 404) return { state: 'missing', phone: null, name: null }
    if (!response.ok) return UNREACHABLE
    const body = (await response.json().catch(() => null)) as { status?: unknown; me?: { id?: unknown; pushName?: unknown } | null } | null
    const state = WAHA_STATES.find((s) => s === body?.status) ?? 'FAILED'
    const name = typeof body?.me?.pushName === 'string' ? body.me.pushName.slice(0, 80) : null
    return { state, phone: phoneOf(body?.me?.id), name }
  }

  return {
    status,

    /** Crea la sesión si no existe y la arranca si estaba detenida. Repetirlo no hace daño. */
    async start(session: string): Promise<void> {
      const live = await status(session)
      if (live.state === 'unreachable') throw down()
      let response: Response | null = null
      if (live.state === 'missing') response = await call('/api/sessions', 'POST', { name: session, start: true })
      else if (live.state === 'STOPPED' || live.state === 'FAILED') response = await call(path(session, '/start'), 'POST')
      if (response && !response.ok) throw down()
    },

    /** QR para vincular el teléfono, como imagen PNG en base64 (data URL); null si no hay QR. */
    async qr(session: string): Promise<string | null> {
      const response = await call(`/api/${encodeURIComponent(session)}/auth/qr?format=image`).catch(() => null)
      if (!response?.ok) return null
      const body = (await response.json().catch(() => null)) as { mimetype?: unknown; data?: unknown } | null
      if (body?.mimetype !== 'image/png' || typeof body.data !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(body.data)) return null
      return `data:image/png;base64,${body.data}`
    },

    /** Desvincula el teléfono y borra la sesión de WAHA. Si ya no existía, no pasa nada. */
    async remove(session: string): Promise<void> {
      await call(path(session, '/logout'), 'POST').catch(() => null)
      const response = await call(path(session), 'DELETE').catch(() => null)
      if (!response || (!response.ok && response.status !== 404)) throw down()
    },
  }
}

export type WahaSessions = ReturnType<typeof createWahaSessions>
