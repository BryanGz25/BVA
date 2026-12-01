import cors from 'cors'
import helmet from 'helmet'
import type { RequestHandler } from 'express'
import { config } from '../config/env.js'
import { SecurityBlock } from '../models/security.js'
import { clientIp } from '../utils/clientIp.js'
import { HttpError } from '../utils/httpError.js'

/** Cabeceras de seguridad. Es una API JSON: no debe cargar nada ni mostrarse dentro de un marco. */
export const securityHeaders = (): RequestHandler =>
  helmet({
    contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
    crossOriginResourcePolicy: { policy: 'same-site' },
    referrerPolicy: { policy: 'no-referrer' },
    hsts: config.isProduction ? { maxAge: 31_536_000, includeSubDomains: true, preload: true } : false,
  })

/** CORS solo para los orígenes de la lista, con cookies. Nunca "*". */
export const corsPolicy = (): RequestHandler =>
  cors({
    origin: (origin, callback) => callback(null, !origin || config.corsOrigins.includes(origin)),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type'],
    maxAge: 600,
  })

/** Las respuestas de sesión y administración no deben quedar en ninguna caché. */
export const noStore: RequestHandler = (_req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

/**
 * Defensa contra CSRF para peticiones que cambian datos: el Origin debe ser uno de los permitidos
 * (el navegador lo envía siempre y la página de otro sitio no puede falsificarlo) y el cuerpo,
 * JSON. Se suma a la cookie SameSite=Strict.
 */
export const requireSameOrigin: RequestHandler = (req, _res, next) => {
  if (SAFE_METHODS.has(req.method)) return next()
  const origin = req.get('origin')
  if (!origin || !config.corsOrigins.includes(origin)) return next(new HttpError(403, 'Origen no permitido'))
  const hasBody = Number(req.get('content-length') ?? 0) > 0 || Boolean(req.get('transfer-encoding'))
  if (hasBody && !req.is('application/json')) return next(new HttpError(415, 'El contenido debe ser JSON'))
  return next()
}

/**
 * Rechaza a las IP bloqueadas. Las rutas de administración con sesión de super administrador
 * no pasan por aquí (así una IP bloqueada nunca deja a todos sin poder desbloquear);
 * el ingreso de administradores sí.
 */
export const blockedIpGuard: RequestHandler = async (req, _res, next) => {
  // Express no distingue mayúsculas ni la barra final: se normaliza para que
  // «/admin/AUTH/login/» no se salte el bloqueo como si fuera otra ruta del área de administración.
  const path = req.path.toLowerCase().replace(/\/+$/, '')
  const adminArea = path.startsWith('/admin/') && path !== '/admin/auth/login'
  if (adminArea) return next()
  if (await SecurityBlock.isIpBlocked(clientIp(req))) {
    return next(new HttpError(403, 'Acceso bloqueado. Contacte al administrador.'))
  }
  return next()
}
