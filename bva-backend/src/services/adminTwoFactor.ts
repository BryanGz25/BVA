import { config } from '../config/env.js'
import type { SuperAdmin } from '../models/SuperAdmin.js'
import { openSecret, sealSecret, verifyTotp } from '../utils/totp.js'

/** Secreto TOTP de un administrador, cifrado con una llave derivada de JWT_SECRET. */
export const sealAdminSecret = (secret: string) => sealSecret(secret, config.jwt.secret)
export const openAdminSecret = (sealed: string) => openSecret(sealed, config.jwt.secret)

/**
 * Para el ingreso: revisa el código si la cuenta tiene segundo factor. Si es válido deja el paso
 * usado en `admin.totpLastStep` (quien llama guarda), así ese código no sirve otra vez.
 */
export function checkAdminSecondFactor(admin: SuperAdmin, code: string | null): 'ok' | 'missing' | 'invalid' {
  if (!admin.totpSecret) return 'ok'
  if (!code) return 'missing'
  const step = verifyTotp(openAdminSecret(admin.totpSecret), code, admin.totpLastStep ?? null)
  if (step === null) return 'invalid'
  admin.totpLastStep = step
  return 'ok'
}
