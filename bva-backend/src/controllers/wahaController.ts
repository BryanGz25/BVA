import type { RequestHandler } from 'express'
import { receiveWahaWebhook, type WahaIncomingMessage } from 'bva-agents'
import type { WahaConfig } from '../config/waha.js'
import { createWahaInbox, processWahaMessage, type WahaSender } from '../services/wahaService.js'
import { HttpError } from '../utils/httpError.js'
import { logger } from '../utils/logger.js'

/**
 * POST /api/webhooks/waha — evento firmado por WAHA (cabecera X-Webhook-Hmac).
 * 401 firma ausente o falsa, 400 cuerpo inválido, 204 guardado, repetido o ignorado. Un fallo al
 * guardar responde 5xx para que WAHA reintente. La respuesta con IA se hace después de contestar.
 */
export const wahaWebhook =
  (config: WahaConfig, sender?: WahaSender): RequestHandler =>
  async (req, res) => {
    const stored: WahaIncomingMessage[] = []
    const inbox = createWahaInbox(config, (message) => stored.push(message))
    const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0)
    const result = await receiveWahaWebhook(raw, req.get('x-webhook-hmac') ?? null, config.secret, inbox)
    if (result === 'unauthorized') throw new HttpError(401, 'Firma no válida')
    if (result === 'invalid') throw new HttpError(400, 'Evento no válido')
    res.status(204).end()
    for (const message of stored) {
      void processWahaMessage(config, message, sender).catch((error: unknown) => {
        logger.error('no se pudo atender un mensaje de WhatsApp', { tenantId: message.tenantId, error })
      })
    }
  }
