import rateLimit from 'express-rate-limit'
import { config } from '../config/env.js'

export type RateLimits = { global: number; login: number; admin: number; publicForm: number; tracking: number }

const message = { error: 'Demasiadas peticiones. Intente de nuevo en unos minutos.' }

const limiter = (limit: number, keyGenerator?: (req: import('express').Request) => string) =>
  rateLimit({
    windowMs: config.rateLimit.windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message,
    ...(keyGenerator ? { keyGenerator } : {}),
  })

/**
 * Límites de peticiones. Se crean por aplicación (cada una con su propio contador).
 *  - global: por IP, en toda la API.
 *  - login: por IP, en los ingresos (además del bloqueo por intentos fallidos).
 *  - admin: por cuenta con sesión (o IP), en el área de administración.
 *  - publicForm: por IP, en formularios públicos como el contacto.
 *  - tracking: por IP, en la consulta de seguimiento (frena adivinar códigos).
 */
export function createRateLimiters(overrides: Partial<RateLimits> = {}) {
  const limits: RateLimits = { ...config.rateLimit, ...overrides }
  return {
    global: limiter(limits.global),
    login: limiter(limits.login),
    admin: limiter(limits.admin, (req) => (req.user ? `${req.user.kind}:${req.user.id}` : (req.ip ?? 'desconocida'))),
    publicForm: limiter(limits.publicForm),
    tracking: limiter(limits.tracking),
  }
}
