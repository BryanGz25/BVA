/** Claves que nunca deben quedar en la bitácora, ni como valor anterior ni como nuevo. */
const SENSITIVE_KEY = /pass(word)?|secret|token|hash|authorization|cookie|api[-_]?key/i
const MAX_TEXT = 500

/** Copia el objeto sin datos sensibles y con textos acotados, para guardarlo en la bitácora. */
export function sanitizeForAudit(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return null
  if (typeof value === 'string') return value.length > MAX_TEXT ? `${value.slice(0, MAX_TEXT)}…` : value
  if (typeof value === 'number' || typeof value === 'boolean') return value
  if (value instanceof Date) return value.toISOString()
  if (depth >= 3) return '[…]'
  if (Array.isArray(value)) return value.slice(0, 50).map((item) => sanitizeForAudit(item, depth + 1))
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      out[key] = SENSITIVE_KEY.test(key) ? '[oculto]' : sanitizeForAudit(item, depth + 1)
    }
    return out
  }
  return String(value)
}

/** Escapa % y _ para usar el texto del usuario dentro de un LIKE como texto literal. */
export const escapeLike = (text: string) => text.replace(/[\\%_]/g, (char) => `\\${char}`)
