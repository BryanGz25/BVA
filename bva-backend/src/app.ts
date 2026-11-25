import express from 'express'
import { config } from './config/env.js'
import { createRouter } from './routes/index.js'
import { errorHandler, notFound } from './middlewares/errorHandler.js'
import { corsPolicy, requireSameOrigin, securityHeaders } from './middlewares/httpSecurity.js'
import type { RateLimits } from './middlewares/rateLimiters.js'

export type AppOptions = { rateLimits?: Partial<RateLimits> }

/** Aplicación Express sin arrancar el servidor (así se puede probar). */
export function createApp({ rateLimits }: AppOptions = {}) {
  const app = express()
  app.disable('x-powered-by')
  // Detrás de un proxy (Nginx, Railway, Render) la IP real viene en X-Forwarded-For;
  // sin proxy se ignora esa cabecera para que nadie pueda falsearla.
  app.set('trust proxy', config.trustProxy)

  app.use(securityHeaders())
  app.use(corsPolicy())
  app.use(requireSameOrigin)
  app.use(express.json({ limit: '100kb', strict: true }))

  app.use('/api', createRouter(rateLimits))
  app.use(notFound)
  app.use(errorHandler)
  return app
}
