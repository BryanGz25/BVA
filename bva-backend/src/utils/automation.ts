import { createHmac } from 'node:crypto'
import { config } from '../config/env.js'

/**
 * Avisa a la automatización (n8n) de un evento, desde el servidor. El cuerpo va firmado con
 * HMAC-SHA256 en `X-BVA-Signature` para que n8n verifique que viene de la API, y la llamada tiene
 * tiempo límite. Nunca bloquea ni hace fallar la petición original: si n8n no responde, la
 * solicitud ya quedó guardada en la base y en el CRM.
 */
export async function notifyAutomation(event: string, data: Record<string, unknown>): Promise<boolean> {
  const { webhookUrl, secret, timeoutMs } = config.automation
  if (!webhookUrl) return false
  const body = JSON.stringify({ event, at: new Date().toISOString(), data })
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (secret) headers['X-BVA-Signature'] = createHmac('sha256', secret).update(body).digest('hex')
  try {
    const res = await fetch(webhookUrl, { method: 'POST', headers, body, signal: AbortSignal.timeout(timeoutMs) })
    return res.ok
  } catch {
    return false
  }
}
