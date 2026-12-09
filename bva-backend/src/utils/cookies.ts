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

/** Paso intermedio del ingreso (segundo factor o código de Google): solo lo lee la API. */
export const CHALLENGE_COOKIE = 'bva_mfa'
/** Estado del inicio con Google (anti-CSRF). Debe viajar en la vuelta de Google: SameSite=Lax. */
export const OAUTH_COOKIE = 'bva_oauth'

const challengeOptions = (path: string) =>
  ({ httpOnly: true, secure: config.session.cookieSecure, sameSite: 'strict', path }) as const

export function setChallengeCookie(res: Response, token: string, expires: Date): void {
  res.cookie(CHALLENGE_COOKIE, token, { ...challengeOptions('/api'), expires })
}

export function clearChallengeCookie(res: Response): void {
  res.clearCookie(CHALLENGE_COOKIE, challengeOptions('/api'))
}

export function setOauthCookie(res: Response, token: string, expires: Date): void {
  res.cookie(OAUTH_COOKIE, token, { httpOnly: true, secure: config.session.cookieSecure, sameSite: 'lax', path: '/api/auth/google', expires })
}

export function clearOauthCookie(res: Response): void {
  res.clearCookie(OAUTH_COOKIE, { httpOnly: true, secure: config.session.cookieSecure, sameSite: 'lax', path: '/api/auth/google' })
}
