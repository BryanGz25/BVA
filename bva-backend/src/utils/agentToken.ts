import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

/**
 * Tokens de agente: bva_agt_<prefijo 8 hex>_<secreto 43 base64url> (256 bits aleatorios).
 * Al ser aleatorios y largos basta SHA-256 para guardarlos (bcrypt sería lento sin ganar nada).
 * El prefijo permite encontrar el registro sin recorrer la tabla.
 */
export const AGENT_TOKEN_PATTERN = /^bva_agt_([0-9a-f]{8})_([A-Za-z0-9_-]{43})$/

export const hashAgentToken = (token: string) => createHash('sha256').update(token, 'utf8').digest('hex')

export function generateAgentToken(): { token: string; prefix: string; tokenHash: string } {
  const prefix = randomBytes(4).toString('hex')
  const token = `bva_agt_${prefix}_${randomBytes(32).toString('base64url')}`
  return { token, prefix, tokenHash: hashAgentToken(token) }
}

/** Devuelve el prefijo si el texto tiene forma de token de agente. */
export const parseAgentToken = (value: string): string | null => value.match(AGENT_TOKEN_PATTERN)?.[1] ?? null

/** Compara en tiempo constante el token recibido con el hash guardado. */
export function agentTokenMatches(token: string, storedHash: string): boolean {
  const received = Buffer.from(hashAgentToken(token), 'hex')
  const stored = Buffer.from(storedHash, 'hex')
  return received.length === stored.length && timingSafeEqual(received, stored)
}
