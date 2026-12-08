/** Configuración de WhatsApp con WAHA (opcional). */
export type WahaConfig = Readonly<{
  /** Clave HMAC-SHA512 configurada en el webhook de WAHA. */
  secret: string
  /**
   * Sesión de WAHA -> identificador (slug) de la empresa dueña, fijada en el servidor. Es opcional:
   * lo normal es que cada empresa conecte su número desde el panel (tabla `waha_sessions`).
   */
  sessions: ReadonlyMap<string, string>
  /** Para responder: URL y clave de la API de WAHA. Sin ellas los mensajes solo se guardan. */
  api: Readonly<{ baseUrl: string; apiKey: string }> | null
}>

export type WahaEnv = { secret?: string; sessions?: string; baseUrl?: string; apiKey?: string }

const SESSION = /^[\w-]{1,64}$/
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/

/** "sesion1:empresa-a,sesion2:empresa-b" */
function parseSessions(value: string): Map<string, string> {
  const map = new Map<string, string>()
  for (const pair of value.split(',').map((item) => item.trim()).filter(Boolean)) {
    const [session = '', slug = '', ...rest] = pair.split(':').map((item) => item.trim())
    if (rest.length || !SESSION.test(session) || !SLUG.test(slug)) {
      throw new Error('WAHA_SESSIONS: use el formato sesion:identificador-de-empresa')
    }
    if (map.has(session)) throw new Error(`WAHA_SESSIONS: la sesión ${session} está repetida`)
    map.set(session, slug)
  }
  return map
}

/** Valida las variables de WAHA. Sin secreto devuelve null (apagado); a medias, detiene el arranque. */
export function parseWaha(env: WahaEnv, isProduction: boolean): WahaConfig | null {
  const secret = env.secret?.trim()
  if (!secret) return null
  if (secret.length < 24) throw new Error('WAHA_WEBHOOK_SECRET debe tener al menos 24 caracteres')
  const sessions = parseSessions(env.sessions ?? '')
  const baseUrl = env.baseUrl?.trim()
  const apiKey = env.apiKey?.trim()
  if (Boolean(baseUrl) !== Boolean(apiKey)) throw new Error('WAHA_BASE_URL y WAHA_API_KEY van juntas')
  if (baseUrl) {
    const url = new URL(baseUrl)
    // `waha` es el nombre del servicio en una red interna de contenedores.
    const internal = ['localhost', '127.0.0.1', 'waha'].includes(url.hostname)
    if (isProduction && url.protocol !== 'https:' && !internal) throw new Error('En producción WAHA_BASE_URL debe usar https')
  }
  return Object.freeze({ secret, sessions, api: baseUrl && apiKey ? Object.freeze({ baseUrl, apiKey }) : null })
}
