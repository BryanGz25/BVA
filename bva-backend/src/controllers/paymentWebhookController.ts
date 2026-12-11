import type { Request, Response } from 'express'
import type { GatewayMode } from '../models/agentCommerce.js'
import { config } from '../config/env.js'
import { linkPendingRecurring, processGatewayEvent } from '../services/agentBilling.js'
import { paypalRequest, type PaypalNotice } from '../services/paypal.js'
import { applyPaypalNotice } from '../services/paypalNotices.js'
import type { GatewayEvent } from '../services/paymentGateway.js'
import { logger } from '../utils/logger.js'

/**
 * POST /api/webhooks/payments/onvo — aplica un aviso de ONVO. La firma y el formato ya los revisó
 * `verifyOnvoWebhook` (middlewares/signedWebhook.ts). Responde 200 también cuando el aviso se ignora
 * o la compra no existe (no tiene sentido que ONVO lo reintente); si falla la base, el error 5xx
 * hace que ONVO lo reintente y no se pierda.
 */
export async function onvoWebhook(_req: Request, res: Response): Promise<void> {
  const event = res.locals.paymentEvent as GatewayEvent | null
  const mode = res.locals.gatewayMode as GatewayMode
  if (!event) {
    res.json({ received: true, result: 'ignored' })
    return
  }
  // Un aviso de prueba no toca compras reales, ni al revés.
  if (event.mode !== mode) {
    logger.warn('aviso de ONVO en otro modo', { type: event.type, mode: event.mode })
    res.json({ received: true, result: 'ignored' })
    return
  }
  const result = await processGatewayEvent(event, 'onvo')
  res.json({ received: true, result })
  // Primer mes pagado: el cobro recurrente se crea ya, después de responder (ONVO exige respuesta en
  // menos de 10 s). Si ONVO falla, el barrido de cada hora lo reintenta.
  if (result === 'processed' && event.type === 'checkout.paid') {
    void linkPendingRecurring().catch((error: unknown) => logger.error('no se pudo enlazar el cobro recurrente', { error }))
  }
}

/**
 * POST /api/webhooks/payments/paypal — aplica un aviso de PayPal ya verificado por
 * `verifyPaypalWebhook`. Igual que con ONVO: 200 aunque se ignore; un error 5xx hace que PayPal lo
 * reintente. Un pago aprobado se captura aquí mismo.
 */
export async function paypalWebhook(_req: Request, res: Response): Promise<void> {
  const notice = res.locals.paypalNotice as PaypalNotice | null
  const settings = config.payments.paypal!
  const result = notice ? await applyPaypalNotice(notice, paypalRequest(settings), settings.mode) : 'ignored'
  res.json({ received: true, result })
}

/** Cada pasarela con su controlador (la ruta ya pasó por `verifyPaymentWebhook`). */
export const paymentWebhook = (req: Request, res: Response): Promise<void> =>
  req.params.provider === 'paypal' ? paypalWebhook(req, res) : onvoWebhook(req, res)
