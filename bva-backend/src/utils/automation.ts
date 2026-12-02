import { createHmac, randomUUID } from 'node:crypto'
import { config } from '../config/env.js'
import { logger } from './logger.js'

/** Cabeceras que n8n verifica (el flujo rechaza diferencias de más de 300 s con su reloj). */
export const AUTOMATION_HEADERS = Object.freeze({ timestamp: 'X-BVA-Timestamp', signature: 'X-BVA-Signature' })

/**
 * Firma de un aviso: `sha256=` + hex(HMAC-SHA256(secreto, `${timestamp}.${cuerpo}`)).
 * Firmar el timestamp junto al cuerpo impide reenviar un aviso viejo con otra hora.
 */
export function signAutomationPayload(secret: string, timestamp: string, body: string): string {
  return `sha256=${createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex')}`
}

/**
 * Avisa a la automatización (n8n) de un evento, desde el servidor. El cuerpo es
 * `{ id, event, at, data }` (`id` único por evento, para que n8n descarte duplicados) y va firmado
 * con `X-BVA-Timestamp` (segundos unix) y `X-BVA-Signature`. La llamada tiene tiempo límite y nunca
 * hace fallar la petición original: si n8n no responde, la solicitud ya quedó guardada.
 */
export async function notifyAutomation(event: string, data: Record<string, unknown>): Promise<boolean> {
  const { webhookUrl, secret, timeoutMs } = config.automation
  if (!webhookUrl) return false
  const id = randomUUID()
  const body = JSON.stringify({ id, event, at: new Date().toISOString(), data })
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (secret) {
    const timestamp = String(Math.floor(Date.now() / 1000))
    headers[AUTOMATION_HEADERS.timestamp] = timestamp
    headers[AUTOMATION_HEADERS.signature] = signAutomationPayload(secret, timestamp, body)
  }
  try {
    const res = await fetch(webhookUrl, { method: 'POST', headers, body, signal: AbortSignal.timeout(timeoutMs) })
    if (!res.ok) logger.warn('n8n rechazó el aviso', { event, eventId: id, status: res.status })
    return res.ok
  } catch (error) {
    logger.warn('n8n no respondió', { event, eventId: id, error: error instanceof Error ? error.message : String(error) })
    return false
  }
}
