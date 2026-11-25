import bcrypt from 'bcrypt'
import { config } from '../config/env.js'
import { ValidationError } from './validationError.js'

/** bcrypt solo usa los primeros 72 bytes: una clave más larga se truncaría sin avisar. */
export const PASSWORD_MIN_LENGTH = 8
export const SUPER_ADMIN_PASSWORD_MIN_LENGTH = 12
export const PASSWORD_MAX_BYTES = 72

export type BcryptOptions = { rounds?: number }

/** Valida la política de contraseñas; lanza ValidationError si no se cumple. */
export function assertPasswordPolicy(password: unknown, min = PASSWORD_MIN_LENGTH): asserts password is string {
  if (typeof password !== 'string' || password.length < min) {
    throw new ValidationError(`La contraseña debe tener al menos ${min} caracteres`)
  }
  if (Buffer.byteLength(password, 'utf8') > PASSWORD_MAX_BYTES) {
    throw new ValidationError(`La contraseña no puede pasar de ${PASSWORD_MAX_BYTES} bytes`)
  }
}

/** Hash bcrypt: incluye una sal aleatoria y el costo dentro del propio texto. */
export async function hashPassword(
  password: unknown,
  { rounds = config.bcryptRounds }: BcryptOptions = {},
  min = PASSWORD_MIN_LENGTH,
): Promise<string> {
  assertPasswordPolicy(password, min)
  return bcrypt.hash(password, rounds)
}

// Hash de relleno: si la cuenta no existe se compara igual contra él. Así la respuesta
// tarda lo mismo y no revela qué cuentas están registradas.
const dummyHashes = new Map<number, string>()
export function dummyHash(rounds: number): string {
  let hash = dummyHashes.get(rounds)
  if (!hash) {
    hash = bcrypt.hashSync('bva-dummy-password', rounds)
    dummyHashes.set(rounds, hash)
  }
  return hash
}

/** Compara una contraseña con un hash bcrypt (o con el de relleno si no hay cuenta). */
export async function matchesPassword(
  hash: string | null | undefined,
  password: unknown,
  { rounds = config.bcryptRounds }: BcryptOptions = {},
): Promise<boolean> {
  if (typeof password !== 'string' || Buffer.byteLength(password, 'utf8') > PASSWORD_MAX_BYTES) {
    await bcrypt.compare('x', dummyHash(rounds))
    return false
  }
  const matches = await bcrypt.compare(password, hash ?? dummyHash(rounds))
  return Boolean(hash) && matches
}

/** Si se subió BCRYPT_ROUNDS, devuelve un hash nuevo para renovar el viejo (o null si no hace falta). */
export async function rehashIfWeak(
  hash: string,
  password: string,
  { rounds = config.bcryptRounds }: BcryptOptions = {},
): Promise<string | null> {
  return bcrypt.getRounds(hash) < rounds ? bcrypt.hash(password, rounds) : null
}
