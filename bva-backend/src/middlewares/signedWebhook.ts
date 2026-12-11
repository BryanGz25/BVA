/**
 * Webhooks firmados: la firma se comprueba sobre el cuerpo original (en crudo) antes de leerlo.
 * Si es válida, el cuerpo queda en `res.locals.rawBody` (Buffer) o, para JSON, en `req.body`
 * para que lo revise `validateBody` con su esquema.
 */
import { timingSafeEqual } from 'node:crypto'
import type { RequestHandler } from 'express'
import { config } from '../config/env.js'
import { parseOnvoEvent, verifyOnvoSignature } from '../services/onvo.js'
import { parsePaypalNotice, paypalRequest, verifyPaypalNotice } from '../services/paypal.js'
import { signAutomationPayload } from '../utils/automation.js'
import { HttpError } from '../utils/httpError.js'

/** El cuerpo crudo que dejó `express.raw`; vacío si no llegó como Buffer. */
export const rawBody: RequestHandler = (req, res, next) => {
  res.locals.rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0)
  next()
}

/**
 * Firma de n8n: X-BVA-Timestamp (segundos, ±5 min) y X-BVA-Signature (sha256=HMAC del
 * "timestamp.cuerpo"). Firma válida → el cuerpo se interpreta como JSON.
 */
export const verifyAutomationSignature =
  (secret: string): RequestHandler =>
  (req, _res, next) => {
    const timestamp = req.get('X-BVA-Timestamp') ?? ''
    const signature = req.get('X-BVA-Signature') ?? ''
    if (!/^\d{9,12}$/.test(timestamp) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300 ||
        !/^sha256=[a-f0-9]{64}$/.test(signature) || !Buffer.isBuffer(req.body)) {
      throw new HttpError(401, 'Firma ausente o vencida')
    }
    const raw = req.body.toString('utf8')
    const expected = signAutomationPayload(secret, timestamp, raw)
    if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) throw new HttpError(401, 'Firma inválida')
    try {
      req.body = JSON.parse(raw) as unknown
    } catch {
      throw new HttpError(400, 'JSON inválido')
    }
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) throw new HttpError(400, 'Datos de factura inválidos')
    next()
  }

/**
 * Firma de ONVO Pay (X-Onvo-Signature: t=<unix>,v1=<hex>) sobre el cuerpo crudo. Firma válida → el
 * aviso ya traducido queda en `res.locals.paymentEvent` (null si es un evento que BVA no usa).
 * Sin ONVO configurado responde 503 con Retry-After: ONVO reintenta y no se pierde el aviso.
 */
export const verifyOnvoWebhook: RequestHandler = (req, res, next) => {
  const gateway = config.payments.gateway
  if (gateway?.provider !== 'onvo') {
    res.set('Retry-After', '3600')
    throw new HttpError(503, 'Pagos con ONVO no configurados')
  }
  const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0)
  if (!verifyOnvoSignature(raw, req.get('X-Onvo-Signature'), gateway.webhookSecret)) throw new HttpError(401, 'Firma no válida')
  res.locals.paymentEvent = parseOnvoEvent(raw)
  res.locals.gatewayMode = gateway.mode
  next()
}

/**
 * Aviso de PayPal: se comprueba con la API de PayPal (`verify-webhook-signature`) sobre el cuerpo
 * original. Válido → el aviso traducido queda en `res.locals.paypalNotice` (null si BVA no lo usa).
 * Sin PayPal configurado responde 503 con Retry-After: PayPal reintenta y no se pierde.
 */
export const verifyPaypalWebhook: RequestHandler = async (req, res, next) => {
  const settings = config.payments.paypal
  if (!settings) {
    res.set('Retry-After', '3600')
    throw new HttpError(503, 'Pagos con PayPal no configurados')
  }
  const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0)
  if (!raw.length || !(await verifyPaypalNotice(paypalRequest(settings), settings, (name) => req.get(name), raw))) {
    throw new HttpError(401, 'Firma no válida')
  }
  res.locals.paypalNotice = parsePaypalNotice(raw, settings.mode)
  next()
}

/** Cada pasarela con su verificación; otro nombre en la ruta no existe. */
export const verifyPaymentWebhook: RequestHandler = (req, res, next) => {
  if (req.params.provider === 'onvo') return verifyOnvoWebhook(req, res, next)
  if (req.params.provider === 'paypal') return verifyPaypalWebhook(req, res, next)
  throw new HttpError(404, 'No encontrado')
}
