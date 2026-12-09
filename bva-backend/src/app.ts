import express from 'express'
import { createInvoiceWebhookRouter } from './routes/invoiceWebhook.js'
import { config } from './config/env.js'
import type { WahaConfig } from './config/waha.js'
import { createWebhookRouter } from './routes/webhooks.js'
import { createPaymentWebhookRouter } from './routes/agentStore.js'
import { createRateLimiters } from './middlewares/rateLimiters.js'
import type { WahaSender } from './services/wahaService.js'
import { useGoogleVerifier, type GoogleVerifier } from './services/googleLogin.js'
import { createRouter } from './routes/index.js'
import { errorHandler, notFound } from './middlewares/errorHandler.js'
import { corsPolicy, requireSameOrigin, securityHeaders } from './middlewares/httpSecurity.js'
import { requestId } from './middlewares/requestId.js'
import type { RateLimits, RateLimitStoreFactory } from './middlewares/rateLimiters.js'

export type AppOptions = {
  rateLimits?: Partial<RateLimits>
  /** Almacén compartido para los límites (p. ej. Redis) cuando hay varias instancias. Ver README. */
  rateLimitStore?: RateLimitStoreFactory
  /** WhatsApp (WAHA). Por defecto, lo que diga el entorno; null lo apaga. */
  waha?: WahaConfig | null
  /** Solo pruebas: sustituye el envío por la API de WAHA. */
  wahaSender?: WahaSender
  /** Inicio con Google: por defecto, el de las variables GOOGLE_*; null lo apaga; pruebas: uno falso. */
  google?: GoogleVerifier | null
}

const FILE_UPLOAD = /^\/api\/files\/?$/i

/** Aplicación Express sin arrancar el servidor (así se puede probar). */
export function createApp({ rateLimits, rateLimitStore, waha = config.waha, wahaSender, google }: AppOptions = {}) {
  if (google !== undefined) useGoogleVerifier(google)
  const app = express()
  app.disable('x-powered-by')
  // Detrás de un proxy (Nginx, Railway, Render) la IP real viene en X-Forwarded-For;
  // sin proxy se ignora esa cabecera para que nadie pueda falsearla.
  app.set('trust proxy', config.trustProxy)

  app.use(requestId)
  app.use(securityHeaders())
  if (config.automation.secret) app.use(createInvoiceWebhookRouter(config.automation.secret, rateLimitStore))
  // El webhook firmado va antes de CORS, CSRF y del lector de JSON (necesita el cuerpo en crudo).
  if (waha) app.use(createWebhookRouter(waha, { rateLimits, rateLimitStore, sender: wahaSender }))
  app.use(createPaymentWebhookRouter(createRateLimiters(rateLimits, rateLimitStore).paymentWebhook))
  app.use(corsPolicy())
  app.use(requireSameOrigin)
  const json = express.json({ limit: '100kb', strict: true })
  // La subida de archivos lee su propio cuerpo, más grande, ya con sesión (routes/matrix.ts).
  app.use((req, res, next) => (req.method === 'POST' && FILE_UPLOAD.test(req.path) ? next() : json(req, res, next)))

  app.use('/api', createRouter(rateLimits, rateLimitStore))
  app.use(notFound)
  app.use(errorHandler)
  return app
}
