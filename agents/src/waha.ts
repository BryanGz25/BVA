import { createHmac, timingSafeEqual } from 'node:crypto'

export interface WahaIncomingMessage {
  tenantId: string
  session: string
  messageId: string
  chatId: string
  text: string
  /** Enviado desde el número de la empresa (teléfono, bot o panel). Solo con `includeOwn`. */
  fromMe?: boolean
  /** Foto, audio o documento sin texto: se guarda con un aviso y lo atiende una persona. */
  media?: boolean
  /** Nombre del contacto según WhatsApp, si viene. */
  contactName?: string | null
  /** Cuándo lo recibió WhatsApp (marca de WAHA) o, si no viene, cuándo llegó a BVA. Sirve para no responder mensajes viejos. */
  receivedAt?: Date
}

export interface WahaReceiveOptions {
  /**
   * Guardar también los mensajes propios y los adjuntos sin texto (evento `message.any`), para
   * mostrar la conversación completa. Sin esta opción solo se aceptan mensajes de texto entrantes.
   */
  includeOwn?: boolean
}

/** Texto que se guarda para un adjunto: el contenido se ve en el teléfono. */
export const WAHA_MEDIA_TEXT = '📎 Adjunto (foto, audio o documento): véalo en el teléfono.'

const CHAT = /@(c\.us|lid)$/

export interface WahaInbox {
  /** Resolve the session using BVA's server-side configuration. */
  tenantForSession(session: string): Promise<string | null>
  /** Atomically insert once per (tenantId, session, messageId). */
  insertOnce(message: WahaIncomingMessage): Promise<'stored' | 'duplicate'>
}

export type WahaWebhookResult = 'unauthorized' | 'invalid' | 'ignored' | 'stored' | 'duplicate'

export async function receiveWahaWebhook(
  rawBody: Uint8Array,
  signature: string | null,
  secret: string,
  inbox: WahaInbox,
  options: WahaReceiveOptions = {},
): Promise<WahaWebhookResult> {
  if (!secret.trim()) throw new Error('Falta el secreto del webhook WAHA')
  if (!signature || !/^[a-f0-9]{128}$/i.test(signature)) return 'unauthorized'
  const expected = createHmac('sha512', secret).update(rawBody).digest()
  if (!timingSafeEqual(expected, Buffer.from(signature, 'hex'))) return 'unauthorized'

  let event: unknown
  try {
    event = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(rawBody))
  } catch {
    return 'invalid'
  }
  if (!isRecord(event) || !hasText(event.event)) return 'invalid'
  const all = options.includeOwn === true
  if (event.event !== 'message' && !(all && event.event === 'message.any')) return 'ignored'
  if (!hasText(event.session) || !isRecord(event.payload)) return 'invalid'

  const { id, from, to, fromMe, body, hasMedia, timestamp } = event.payload
  if (typeof fromMe !== 'boolean') return 'invalid'
  if (fromMe && !all) return 'ignored'
  const media = all && !hasText(body) && hasMedia === true
  if (!hasText(body) && !media) return 'ignored'
  const chatId = fromMe ? to : from
  if (!hasText(id) || !hasText(chatId)) return 'invalid'
  if (!CHAT.test(chatId)) return 'ignored'

  const tenantId = await inbox.tenantForSession(event.session)
  if (!tenantId) return 'ignored'
  return inbox.insertOnce({
    tenantId,
    session: event.session,
    messageId: id,
    chatId,
    text: media ? WAHA_MEDIA_TEXT : (body as string),
    receivedAt: receivedAtOf(timestamp),
    ...(all ? { fromMe, media, contactName: fromMe ? null : contactNameOf(event.payload) } : {}),
  })
}

/** El nombre visible del contacto viene en distinto lugar según el motor de WAHA. */
function contactNameOf(payload: Record<string, unknown>): string | null {
  const data = isRecord(payload._data) ? payload._data : {}
  const info = isRecord(data.Info) ? data.Info : {}
  const name = [payload.notifyName, data.notifyName, data.pushName, info.PushName].find(hasText)
  return name ? name.trim().slice(0, 80) : null
}

export function createWahaClient(config: { baseUrl: string; apiKey: string }, request = fetch) {
  const endpoint = new URL('/api/sendText', config.baseUrl)
  if (endpoint.protocol !== 'https:' && endpoint.protocol !== 'http:') {
    throw new Error('WAHA requiere una URL HTTP o HTTPS')
  }
  if (!config.apiKey.trim()) throw new Error('Falta la clave de la API WAHA')

  return {
    async sendText(message: { session: string; chatId: string; text: string }): Promise<unknown> {
      if (!hasText(message.session) || !hasText(message.chatId) || !hasText(message.text)) {
        throw new Error('WAHA requiere sesión, chat y texto')
      }
      const response = await request(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Api-Key': config.apiKey },
        body: JSON.stringify({ session: message.session, chatId: message.chatId, text: message.text }),
        redirect: 'error',
        signal: AbortSignal.timeout(15_000),
      })
      if (!response.ok) throw new Error(`WAHA respondió con HTTP ${response.status}`)
      return response.json()
    },
  }
}

function hasText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Marca de tiempo de WhatsApp (segundos desde 1970). Una marca ausente o absurda se toma como ahora. */
function receivedAtOf(timestamp: unknown): Date {
  const now = Date.now()
  const ms = typeof timestamp === 'number' && Number.isFinite(timestamp) ? timestamp * 1000 : NaN
  // Una marca del futuro (reloj desfasado) no puede hacer que un mensaje viejo parezca nuevo ni al revés.
  return Number.isNaN(ms) || ms > now + 60_000 || ms < 0 ? new Date(now) : new Date(ms)
}
