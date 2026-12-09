import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes, timingSafeEqual } from 'node:crypto'

/**
 * Segundo factor (TOTP, RFC 6238): códigos de 6 dígitos cada 30 segundos, compatibles con Google
 * Authenticator, Microsoft Authenticator, 1Password, etc. Sin dependencias: solo node:crypto.
 * El secreto se guarda cifrado (AES-256-GCM) con una llave derivada del secreto del servidor.
 */
const STEP_SECONDS = 30
const DIGITS = 6
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

export function base32Encode(bytes: Buffer): string {
  let bits = 0
  let value = 0
  let out = ''
  for (const byte of bytes) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31]
  return out
}

export function base32Decode(text: string): Buffer {
  const clean = text.replace(/[\s=-]/g, '').toUpperCase()
  let bits = 0
  let value = 0
  const out: number[] = []
  for (const char of clean) {
    const index = ALPHABET.indexOf(char)
    if (index < 0) throw new Error('Secreto TOTP no válido')
    value = (value << 5) | index
    bits += 5
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255)
      bits -= 8
    }
  }
  return Buffer.from(out)
}

/** Secreto nuevo de 160 bits en base32 (lo que la persona escribe o escanea en su app). */
export const newTotpSecret = () => base32Encode(randomBytes(20))

export const currentStep = (now = Date.now()) => Math.floor(now / 1000 / STEP_SECONDS)

/** Código de un paso de tiempo (HOTP con SHA-1, como piden las apps de autenticación). */
export function totpCode(secret: string, step: number): string {
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(step))
  const hmac = createHmac('sha1', base32Decode(secret)).update(counter).digest()
  const offset = hmac[hmac.length - 1]! & 15
  const number = (hmac.readUInt32BE(offset) & 0x7fffffff) % 10 ** DIGITS
  return String(number).padStart(DIGITS, '0')
}

/**
 * Revisa un código con un paso de tolerancia hacia cada lado (relojes desfasados). Devuelve el paso
 * usado, o null. `lastStep` impide reusar un código ya aceptado (o uno anterior).
 */
export function verifyTotp(secret: string, code: unknown, lastStep: number | null = null, now = Date.now()): number | null {
  const typed = String(code ?? '').replace(/\s/g, '')
  if (!/^\d{6}$/.test(typed)) return null
  const step = currentStep(now)
  for (const candidate of [step - 1, step, step + 1]) {
    if (lastStep !== null && candidate <= lastStep) continue
    if (timingSafeEqual(Buffer.from(totpCode(secret, candidate)), Buffer.from(typed))) return candidate
  }
  return null
}

/** Enlace otpauth:// para la app (también sirve para generar un QR). */
export const otpauthUri = (secret: string, account: string, issuer = 'BVA Admin') =>
  `otpauth://totp/${encodeURIComponent(`${issuer}:${account}`)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=${DIGITS}&period=${STEP_SECONDS}`

const keyFrom = (serverSecret: string) => Buffer.from(hkdfSync('sha256', serverSecret, 'bva-totp-salt', 'bva-totp-v1', 32))

/** Cifra el secreto: "v1.<iv>.<tag>.<datos>" en base64url. */
export function sealSecret(secret: string, serverSecret: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', keyFrom(serverSecret), iv)
  const data = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()])
  return ['v1', iv, cipher.getAuthTag(), data].map((part) => (typeof part === 'string' ? part : part.toString('base64url'))).join('.')
}

export function openSecret(sealed: string, serverSecret: string): string {
  const [version, iv, tag, data] = sealed.split('.')
  if (version !== 'v1' || !iv || !tag || !data) throw new Error('Secreto TOTP dañado')
  const decipher = createDecipheriv('aes-256-gcm', keyFrom(serverSecret), Buffer.from(iv, 'base64url'))
  decipher.setAuthTag(Buffer.from(tag, 'base64url'))
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64url')), decipher.final()]).toString('utf8')
}
