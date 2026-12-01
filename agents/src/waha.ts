import { createHmac, timingSafeEqual } from 'node:crypto'

export interface WahaIncomingMessage {
  tenantId: string
  session: string
  messageId: string
  chatId: string
  text: string
}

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
  if (event.event !== 'message') return 'ignored'
  if (!hasText(event.session) || !isRecord(event.payload)) return 'invalid'

  const { id, from, fromMe, body } = event.payload
  if (typeof fromMe !== 'boolean') return 'invalid'
  if (fromMe || !hasText(body)) return 'ignored'
  if (!hasText(id) || !hasText(from)) return 'invalid'
  if (!from.endsWith('@c.us') && !from.endsWith('@lid')) return 'ignored'

  const tenantId = await inbox.tenantForSession(event.session)
  if (!tenantId) return 'ignored'
  return inbox.insertOnce({
    tenantId,
    session: event.session,
    messageId: id,
    chatId: from,
    text: body,
  })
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
