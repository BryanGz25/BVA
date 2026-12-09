import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

/**
 * TOTP (RFC 6238) con HMAC-SHA1, 6 dígitos y paso de 30 s: lo que leen Google Authenticator, Authy
 * y casi todas las apps. Se implementa aquí (sin dependencias) y se prueba con los vectores del RFC.
 */
const STEP_SECONDS = 30
const DIGITS = 6
/** Pasos aceptados alrededor del actual (±1 = hasta 30 s de desfase entre el reloj y el teléfono). */
const WINDOW = 1
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

export function base32Encode(bytes: Buffer): string {
  let bits = 0
  let value = 0
  let out = ''
  for (const byte of bytes) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      out += BASE32[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += BASE32[(value << (5 - bits)) & 31]
  return out
}

export function base32Decode(text: string): Buffer {
  const clean = text.replace(/[\s=-]/g, '').toUpperCase()
  let bits = 0
  let value = 0
  const out: number[] = []
  for (const char of clean) {
    const index = BASE32.indexOf(char)
    if (index < 0) throw new Error('Secreto base32 no válido')
    value = (value << 5) | index
    bits += 5
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255)
      bits -= 8
    }
  }
  return Buffer.from(out)
}

/** Secreto nuevo: 160 bits aleatorios (el tamaño que recomienda el RFC 4226). */
export function newTotpSecret(): string {
  return base32Encode(randomBytes(20))
}

/** Número de paso (30 s) para un instante. */
export function stepAt(timeMs: number): number {
  return Math.floor(timeMs / 1000 / STEP_SECONDS)
}

/** Código de un paso concreto (RFC 4226, HOTP sobre el contador del paso). */
export function codeForStep(secretBase32: string, step: number): string {
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(step))
  const digest = createHmac('sha1', base32Decode(secretBase32)).update(counter).digest()
  const offset = digest[digest.length - 1]! & 0x0f
  const binary =
    ((digest[offset]! & 0x7f) << 24) | ((digest[offset + 1]! & 0xff) << 16) | ((digest[offset + 2]! & 0xff) << 8) | (digest[offset + 3]! & 0xff)
  return String(binary % 10 ** DIGITS).padStart(DIGITS, '0')
}

/**
 * Comprueba un código de 6 dígitos. Devuelve el paso que lo validó, o null. Un paso ya usado
 * (`lastStep`) se rechaza: así un código interceptado no sirve dos veces.
 */
export function matchTotp(secretBase32: string, code: string, { now = Date.now(), lastStep = null }: { now?: number; lastStep?: number | null } = {}): number | null {
  if (!/^\d{6}$/.test(code)) return null
  const current = stepAt(now)
  const given = Buffer.from(code)
  let matched: number | null = null
  for (let step = current - WINDOW; step <= current + WINDOW; step++) {
    const expected = Buffer.from(codeForStep(secretBase32, step))
    // Se comparan todos los pasos (sin cortar al primero) para no revelar en qué paso coincidió.
    if (timingSafeEqual(expected, given) && (lastStep === null || step > lastStep)) matched = step
  }
  return matched
}

/** URI que las apps leen (o se pega a mano): otpauth://totp/...  */
export function otpauthUri(secretBase32: string, account: string, issuer: string): string {
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(account)}`
  const params = new URLSearchParams({ secret: secretBase32, issuer, algorithm: 'SHA1', digits: String(DIGITS), period: String(STEP_SECONDS) })
  return `otpauth://totp/${label}?${params.toString()}`
}
