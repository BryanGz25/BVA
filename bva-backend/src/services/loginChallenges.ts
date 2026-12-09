import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { CHALLENGE_PURPOSES, LoginChallenge, type ChallengePurpose } from '../models/authFlows.js'
import type { Id } from '../models/shared.js'
import { CHALLENGE_COOKIE, clearChallengeCookie, clearOauthCookie, parseCookies, setChallengeCookie } from '../utils/cookies.js'

/**
 * Pasos intermedios del ingreso: el que ya probó la contraseña (o a Google) recibe una cookie de un
 * solo uso que solo sirve para completar el segundo factor. Nada abre sesión hasta verificarlo.
 */
export const MAX_CODE_ATTEMPTS = 5
export const CODE_TTL_MS = 10 * 60_000
export const TOTP_TTL_MS = 5 * 60_000
export const RESEND_COOLDOWN_MS = 60_000
export const MAX_RESENDS = 3

export const sha256 = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex')

const tokenHashOf = (token: string) => sha256(token)

/** Código de 6 dígitos para el correo. El hash lo liga al paso: un código no sirve en otro paso. */
export const newEmailCode = () => String(randomInt(0, 1_000_000)).padStart(6, '0')
const codeHashFor = (tokenHash: string, code: string) => sha256(`${tokenHash}:${code}`)

export function codeMatches(row: LoginChallenge, code: string): boolean {
  if (!row.codeHash || !/^\d{6}$/.test(code)) return false
  const expected = Buffer.from(row.codeHash, 'hex')
  const given = Buffer.from(codeHashFor(row.tokenHash, code), 'hex')
  return expected.length === given.length && timingSafeEqual(expected, given)
}

export type NewChallenge = {
  purpose: ChallengePurpose
  subjectKind?: 'super_admin' | 'user' | null
  subjectId?: Id | null
  tenantId?: Id | null
  data?: unknown
  ttlMs: number
  /** Código por correo (se guarda solo su hash). */
  code?: string
}

/** Crea el paso y devuelve el token en claro (solo va en la cookie). */
export async function createChallenge(input: NewChallenge, now = Date.now()): Promise<{ token: string; row: LoginChallenge }> {
  const token = randomBytes(32).toString('base64url')
  const tokenHash = tokenHashOf(token)
  const row = await LoginChallenge.create({
    tokenHash,
    purpose: input.purpose,
    subjectKind: input.subjectKind ?? null,
    subjectId: input.subjectId ?? null,
    tenantId: input.tenantId ?? null,
    codeHash: input.code ? codeHashFor(tokenHash, input.code) : null,
    data: input.data === undefined ? null : JSON.stringify(input.data),
    attempts: 0,
    resends: 0,
    lastSentAt: input.code ? new Date(now) : null,
    expiresAt: new Date(now + input.ttlMs),
    usedAt: null,
  })
  return { token, row }
}

/** Entrega la cookie del paso (caduca junto con el paso). */
export function setChallenge(res: Response, token: string, row: LoginChallenge): void {
  setChallengeCookie(res, token, row.expiresAt)
}

/** El paso vigente de la cookie, si es de uno de esos tipos. Nunca lanza: lo que no sirve es null. */
export async function currentChallenge(req: Request, purposes: ChallengePurpose[], now = new Date()): Promise<LoginChallenge | null> {
  const token = parseCookies(req.headers.cookie)[CHALLENGE_COOKIE]
  if (!token || token.length > 128) return null
  const row = await LoginChallenge.findOne({
    where: { tokenHash: tokenHashOf(token), purpose: { [Op.in]: purposes }, usedAt: null, expiresAt: { [Op.gt]: now } },
  })
  return row
}

/** Marca el paso como usado (solo una vez: si dos peticiones llegan a la vez, una gana). */
export async function consumeChallenge(row: LoginChallenge, now = new Date()): Promise<boolean> {
  const [changed] = await LoginChallenge.update({ usedAt: now }, { where: { id: row.id, usedAt: null } })
  return changed === 1
}

/** Suma un intento fallido. Al llegar al máximo el paso se cierra (y el ingreso debe empezar de nuevo). */
export async function registerAttempt(row: LoginChallenge): Promise<{ exhausted: boolean }> {
  await LoginChallenge.increment('attempts', { where: { id: row.id } })
  const fresh = await LoginChallenge.findByPk(row.id)
  const attempts = fresh?.attempts ?? MAX_CODE_ATTEMPTS
  if (attempts >= MAX_CODE_ATTEMPTS) {
    await consumeChallenge(row)
    return { exhausted: true }
  }
  return { exhausted: false }
}

/** Cambia el código de un paso (reenvío) respetando la pausa y el tope de reenvíos. */
export async function rotateCode(row: LoginChallenge, code: string, now = Date.now()): Promise<'ok' | 'wait' | 'limit'> {
  if (row.resends >= MAX_RESENDS) return 'limit'
  if (row.lastSentAt && now - row.lastSentAt.getTime() < RESEND_COOLDOWN_MS) return 'wait'
  const [changed] = await LoginChallenge.update(
    { codeHash: codeHashFor(row.tokenHash, code), lastSentAt: new Date(now), resends: row.resends + 1 },
    { where: { id: row.id, usedAt: null, resends: row.resends } },
  )
  return changed === 1 ? 'ok' : 'wait'
}

export const readChallengeData = <T>(row: LoginChallenge): T | null => (row.data ? (JSON.parse(row.data) as T) : null)

export function clearChallenge(res: Response): void {
  clearChallengeCookie(res)
}

/** Enmascara un correo para mostrarlo: m***@dominio.cr */
export function maskEmail(email: string): string {
  const [user = '', domain = ''] = email.split('@')
  return `${user.slice(0, 1)}***@${domain}`
}

/** Cancela el paso vigente (si lo hay) y borra la cookie del ingreso con Google. */
export async function cancelChallenge(req: Request, res: Response): Promise<void> {
  const row = await currentChallenge(req, [...CHALLENGE_PURPOSES])
  if (row) await consumeChallenge(row)
  clearChallenge(res)
  clearOauthCookie(res)
}
