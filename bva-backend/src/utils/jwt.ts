import jwt from 'jsonwebtoken'

/** Único algoritmo aceptado. Fijarlo evita el ataque de "alg: none" o el cambio a otro algoritmo. */
export const JWT_ALGORITHM = 'HS256'

export type JwtOptions = {
  secret: string
  expiresIn: string | number
  issuer: string
  audience: string
}

/**
 * Firma el token de acceso. Lleva solo lo necesario para autorizar, nunca datos sensibles:
 * sub = id del usuario, tid = id del tenant, role = rol dentro de ese tenant.
 */
export function signAccessToken(
  user: { id: string | number; tenantId: string | number; role: string },
  { secret, expiresIn, issuer, audience }: JwtOptions,
): string {
  return jwt.sign({ tid: String(user.tenantId), role: user.role }, secret, {
    algorithm: JWT_ALGORITHM,
    subject: String(user.id),
    expiresIn: expiresIn as jwt.SignOptions['expiresIn'],
    issuer,
    audience,
  })
}
