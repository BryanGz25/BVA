import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { config } from '../config/env.js'

/**
 * Cifrado de secretos guardados en la base (AES-256-GCM). La clave sale de MFA_ENCRYPTION_KEY, así
 * quien lea la base sin esa variable no puede usar los secretos. Formato: v1.<iv>.<etiqueta>.<texto>.
 */
const key = createHash('sha256').update(config.mfaKeyMaterial, 'utf8').digest()

export function sealSecret(plain: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const body = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  return ['v1', iv.toString('base64url'), cipher.getAuthTag().toString('base64url'), body.toString('base64url')].join('.')
}

/** Devuelve el texto original, o lanza si el valor fue alterado o no es de esta llave. */
export function openSecret(sealed: string): string {
  const [version, iv, tag, body] = sealed.split('.')
  if (version !== 'v1' || !iv || !tag || !body) throw new Error('Secreto cifrado no válido')
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64url'))
  decipher.setAuthTag(Buffer.from(tag, 'base64url'))
  return Buffer.concat([decipher.update(Buffer.from(body, 'base64url')), decipher.final()]).toString('utf8')
}
