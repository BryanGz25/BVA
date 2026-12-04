import type { RequestHandler } from 'express'
import type { WahaConfig } from '../config/waha.js'
import { processWahaMessage, receiveSignedWaha, type WahaSender } from '../services/wahaService.js'
import { logger } from '../utils/logger.js'

/**
 * POST /api/webhooks/waha — evento firmado por WAHA (cabecera X-Webhook-Hmac). El cuerpo llega en
 * crudo (`rawBody`) y el servicio revisa firma y forma: 401 firma ausente o falsa, 400 cuerpo
 * inválido, 204 guardado, repetido o ignorado. Un fallo al guardar responde 5xx para que WAHA
 * reintente. La respuesta con IA se hace después de contestar.
 */
export const wahaWebhook =
  (config: WahaConfig, sender?: WahaSender): RequestHandler =>
  async (req, res) => {
    const stored = await receiveSignedWaha(config, res.locals.rawBody as Buffer, req.get('x-webhook-hmac') ?? null)
    res.status(204).end()
    for (const message of stored) {
      void processWahaMessage(config, message, sender).catch((error: unknown) => {
        logger.error('no se pudo atender un mensaje de WhatsApp', { tenantId: message.tenantId, error })
      })
    }
  }
