import express, { Router } from 'express'
import type { WahaConfig } from '../config/waha.js'
import { wahaWebhook } from '../controllers/wahaController.js'
import { noStore } from '../middlewares/httpSecurity.js'
import { createRateLimiters, type RateLimits, type RateLimitStoreFactory } from '../middlewares/rateLimiters.js'
import type { WahaSender } from '../services/wahaService.js'
import { rawBody } from '../middlewares/signedWebhook.js'

export const WAHA_PATH = '/api/webhooks/waha'
export const WAHA_BODY_LIMIT = '64kb'

type Options = { rateLimits?: Partial<RateLimits>; rateLimitStore?: RateLimitStoreFactory; sender?: WahaSender }

/**
 * Webhook de WAHA. Se monta ANTES de la defensa CSRF y de `express.json`, y es la única ruta con
 * esa excepción: WAHA no es un navegador (no envía Origin ni cookie) y se autentica con el HMAC
 * del cuerpo original, que por eso se lee en crudo y con tope de tamaño. Sin configuración, la
 * ruta no existe.
 */
export function createWebhookRouter(waha: WahaConfig, { rateLimits, rateLimitStore, sender }: Options = {}) {
  const router = Router()
  const limiters = createRateLimiters(rateLimits, rateLimitStore)
  router.post(WAHA_PATH, noStore, limiters.waha, express.raw({ type: () => true, limit: WAHA_BODY_LIMIT }), rawBody, wahaWebhook(waha, sender))
  return router
}
