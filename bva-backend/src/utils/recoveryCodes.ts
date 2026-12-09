import { createHash, randomInt } from 'node:crypto'

/**
 * Códigos de recuperación del super administrador: se muestran una sola vez y se guardan solo su
 * SHA-256. Sin letras ni cifras que se confunden (0/O, 1/I/L). Cada código sirve una vez.
 */
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
export const RECOVERY_CODE_COUNT = 10

/** Un código de 8 caracteres en dos grupos: XXXX-XXXX (≈40 bits, con el límite de intentos). */
export function newRecoveryCode(): string {
  let raw = ''
  for (let i = 0; i < 8; i++) raw += ALPHABET[randomInt(ALPHABET.length)]
  return `${raw.slice(0, 4)}-${raw.slice(4)}`
}

/** Forma de un código de recuperación (con o sin guion): ocho caracteres, a diferencia del código TOTP de 6 dígitos. */
export const isRecoveryCodeShape = (value: string) => /^[A-Z0-9]{4}[-\s]?[A-Z0-9]{4}$/.test(value.trim().toUpperCase())

export const hashRecoveryCode = (code: string) =>
  createHash('sha256').update(code.trim().toUpperCase().replace(/[\s-]/g, ''), 'utf8').digest('hex')
