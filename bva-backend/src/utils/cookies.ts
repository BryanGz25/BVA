import type { Response } from 'express'
import { config } from '../config/env.js'

/** Lee la cabecera Cookie sin dependencias externas. Ignora valores mal codificados. */
export function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {}
  if (!header) return out
  for (const part of header.split(';')) {
    const index = part.indexOf('=')
    if (index < 1) continue
    const name = part.slice(0, index).trim()
    try {
      out[name] = decodeURIComponent(part.slice(index + 1).trim())
    } catch {
      /* cookie corrupta: se ignora */
    }
  }
  return out
}

const baseOptions = () =>
  ({
    httpOnly: true, // JavaScript de la página no puede leerla (frena el robo por XSS)
    secure: config.session.cookieSecure, // solo por HTTPS en producción
    sameSite: 'strict', // no viaja en peticiones iniciadas desde otros sitios
    path: '/',
  }) as const

/** Guarda el token en la cookie. `expires` es el mismo instante en que caduca el token. */
export function setSessionCookie(res: Response, token: string, expires: Date): void {
  res.cookie(config.session.cookieName, token, { ...baseOptions(), expires })
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(config.session.cookieName, baseOptions())
}
