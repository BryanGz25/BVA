import rateLimit, { type Store } from 'express-rate-limit'
import type { Request } from 'express'
import { config } from '../config/env.js'

export type RateLimits = { global: number; login: number; admin: number; publicForm: number; tracking: number; waha: number; paymentWebhook: number }

/**
 * Fábrica de almacenes para los contadores. Sin ella cada proceso cuenta en su propia memoria,
 * lo que basta con UNA instancia. Con varias instancias hay que pasar un almacén compartido
 * (por ejemplo `rate-limit-redis` conectado a REDIS_URL):
 *   createApp({ rateLimitStore: (name) => new RedisStore({ prefix: `rl:${name}:`, sendCommand }) })
 * Cada límite recibe su propio nombre para no mezclar contadores. Ver README («Límites de peticiones»).
 */
export type RateLimitStoreFactory = (name: string) => Store

const message = { error: 'Demasiadas peticiones. Intente de nuevo en unos minutos.' }

type LimiterOptions = {
  name: string
  limit: number
  windowMs?: number
  keyGenerator?: (req: Request) => string
  message?: Record<string, string>
}

/** Crea un límite de peticiones con el almacén indicado (en memoria si no hay ninguno). */
export function makeLimiter(options: LimiterOptions, store?: RateLimitStoreFactory) {
  return rateLimit({
    windowMs: options.windowMs ?? config.rateLimit.windowMs,
    limit: options.limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: options.message ?? message,
    ...(options.keyGenerator ? { keyGenerator: options.keyGenerator } : {}),
    ...(store ? { store: store(options.name) } : {}),
  })
}

/**
 * Límites de peticiones. Se crean por aplicación (cada una con su propio contador).
 *  - global: por IP, en toda la API.
 *  - login: por IP, en los ingresos (además del bloqueo por intentos fallidos).
 *  - admin: por cuenta con sesión (o IP), en el área de administración.
 *  - publicForm: por IP, en formularios públicos como el contacto.
 *  - tracking: por IP, en la consulta de seguimiento (frena adivinar códigos).
 *  - waha: por IP y por minuto, en el webhook de WhatsApp.
 *  - paymentWebhook: por IP y por minuto, en el aviso de la pasarela de pagos.
 */
export function createRateLimiters(overrides: Partial<RateLimits> = {}, store?: RateLimitStoreFactory) {
  const limits: RateLimits = { ...config.rateLimit, ...overrides }
  const byAccount = (req: Request) => (req.user ? `${req.user.kind}:${req.user.id}` : (req.ip ?? 'desconocida'))
  return {
    global: makeLimiter({ name: 'global', limit: limits.global }, store),
    login: makeLimiter({ name: 'login', limit: limits.login }, store),
    admin: makeLimiter({ name: 'admin', limit: limits.admin, keyGenerator: byAccount }, store),
    publicForm: makeLimiter({ name: 'publicForm', limit: limits.publicForm }, store),
    tracking: makeLimiter({ name: 'tracking', limit: limits.tracking }, store),
    waha: makeLimiter({ name: 'waha', limit: limits.waha, windowMs: 60_000 }, store),
    paymentWebhook: makeLimiter({ name: 'paymentWebhook', limit: limits.paymentWebhook, windowMs: 60_000 }, store),
  }
}
