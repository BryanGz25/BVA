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

/** Token de agente en la cabecera: lo usan n8n y las tareas autónomas, que no envían Origin. */
const AGENT_BEARER = /^Bearer bva_agt_\S+$/

/**
 * Defensa contra CSRF para peticiones que cambian datos: el Origin debe ser uno de los permitidos
 * (el navegador lo envía siempre y la página de otro sitio no puede falsificarlo) y el cuerpo,
 * JSON. Se suma a la cookie SameSite=Strict.
 * Excepción: las rutas de agentes con token `bva_agt_...`. Esa credencial va en una cabecera que
 * otro sitio no puede añadir (CORS no permite Authorization) y no usa la cookie, así que no hay CSRF.
 */
export const requireSameOrigin: RequestHandler = (req, _res, next) => {
  if (SAFE_METHODS.has(req.method)) return next()
  const agentToken = req.originalUrl.startsWith('/api/agents/') && AGENT_BEARER.test(req.get('authorization') ?? '')
  const origin = req.get('origin')
  if (!agentToken && (!origin || !config.corsOrigins.includes(origin))) {
    return next(new HttpError(403, 'Origen no permitido'))
  }
  const hasBody = Number(req.get('content-length') ?? 0) > 0 || Boolean(req.get('transfer-encoding'))
  if (hasBody && !req.is('application/json')) return next(new HttpError(415, 'El contenido debe ser JSON'))
  return next()
}

const PRE_SESSION_ADMIN = new Set(['/admin/auth/login', '/admin/auth/mfa', '/admin/auth/mfa/setup', '/admin/auth/mfa/confirm'])

/**
 * Rechaza a las IP bloqueadas. Las rutas de administración con sesión de super administrador
 * no pasan por aquí (así una IP bloqueada nunca deja a todos sin poder desbloquear);
 * el ingreso de administradores sí.
 */
export const blockedIpGuard: RequestHandler = async (req, _res, next) => {
  // Express no distingue mayúsculas ni la barra final: se normaliza para que
  // «/admin/AUTH/login/» no se salte el bloqueo como si fuera otra ruta del área de administración.
  const path = req.path.toLowerCase().replace(/\/+$/, '')
  // Solo lo que va después de tener sesión queda exento. Los pasos previos (contraseña y segundo
  // factor) sí se bloquean: una IP bloqueada no puede seguir probando códigos.
  const adminArea = path.startsWith('/admin/') && !PRE_SESSION_ADMIN.has(path)
  if (adminArea) return next()
  // Con caché de 30 s en memoria: no se consulta la base en cada petición.
  if (await SecurityBlock.isIpBlockedCached(clientIp(req))) {
    return next(new HttpError(403, 'Acceso bloqueado. Contacte al administrador.'))
  }
  return next()
}
