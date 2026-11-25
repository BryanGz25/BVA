import jwt from 'jsonwebtoken'
import type { SubjectKind } from '../models/security.js'

/** Único algoritmo aceptado. Fijarlo evita el ataque de "alg: none" o el cambio a otro algoritmo. */
export const JWT_ALGORITHM = 'HS256'

export type JwtOptions = { secret: string; issuer: string; audience: string }

export type SessionClaims = {
  /** Id de la cuenta (super administrador o usuario de empresa). */
  sub: string
  /** Id de la sesión en el servidor: sin sesión vigente el token no sirve. */
  sid: string
  kind: SubjectKind
  tenantId: string | null
  role: string
}

/**
 * Firma el token de la cookie de sesión. Su `exp` es el mismo instante en que caduca la cookie
 * y la inactividad permitida, así que token, cookie y sesión vencen juntos.
 */
export function signSessionToken(
  claims: { subjectId: string | number; sessionId: string; kind: SubjectKind; tenantId: string | number | null; role: string },
  expiresAt: Date,
  { secret, issuer, audience }: JwtOptions,
): string {
  return jwt.sign(
    {
      sid: claims.sessionId,
      typ: claims.kind,
      tid: claims.tenantId == null ? '0' : String(claims.tenantId),
      role: claims.role,
      exp: Math.floor(expiresAt.getTime() / 1000),
    },
    secret,
    { algorithm: JWT_ALGORITHM, subject: String(claims.subjectId), issuer, audience },
  )
}

/** Verifica firma, algoritmo, emisor, audiencia y vencimiento. Lanza si algo falla. */
export function verifySessionToken(token: string, { secret, issuer, audience }: JwtOptions): SessionClaims {
  const payload = jwt.verify(token, secret, { algorithms: [JWT_ALGORITHM], issuer, audience })
  if (typeof payload === 'string' || !payload.sub || typeof payload.sid !== 'string') {
    throw new jwt.JsonWebTokenError('Token inválido')
  }
  if (payload.typ !== 'super_admin' && payload.typ !== 'user') throw new jwt.JsonWebTokenError('Token inválido')
  return {
    sub: payload.sub,
    sid: payload.sid,
    kind: payload.typ,
    tenantId: payload.tid && payload.tid !== '0' ? String(payload.tid) : null,
    role: String(payload.role ?? ''),
  }
}
