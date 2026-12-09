import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import type { Request, Response } from 'express'
import { CodeChallengeMethod, OAuth2Client } from 'google-auth-library'
import { Op } from 'sequelize'
import { config } from '../config/env.js'
import { OauthFlow, LoginChallenge } from '../models/authFlows.js'
import { SecurityBlock, AuditLog } from '../models/security.js'
import { normalizeEmail } from '../models/SuperAdmin.js'
import { Tenant } from '../models/Tenant.js'
import { User } from '../models/User.js'
import type { Id } from '../models/shared.js'
import { HttpError } from '../utils/httpError.js'
import { anonymousContext, completeLogin, recordLoginFailure, type LoginInput } from '../utils/loginFlow.js'
import { clearOauthCookie, OAUTH_COOKIE, parseCookies, setOauthCookie } from '../utils/cookies.js'
import { openSecret, sealSecret } from '../utils/secretBox.js'
import { sendMail } from './mailer.js'
import {
  CODE_TTL_MS,
  codeMatches,
  consumeChallenge,
  createChallenge,
  currentChallenge,
  maskEmail,
  newEmailCode,
  readChallengeData,
  registerAttempt,
  rotateCode,
  sha256,
  setChallenge,
  clearChallenge,
  MAX_RESENDS,
  RESEND_COOLDOWN_MS,
} from './loginChallenges.js'

/** Mismo texto para todo fallo del inicio con Google: no revela si la cuenta existe ni qué falló. */
export const GOOGLE_FAILED = 'No fue posible iniciar sesión con Google. Intente de nuevo o use su contraseña.'
const OAUTH_TTL_MS = 10 * 60_000
const MAX_TENANTS_PER_EMAIL = 10

/** Identidad que Google confirma: el `sub` es estable; el correo solo vale si Google lo marca verificado. */
export type GoogleIdentity = { sub: string; email: string; emailVerified: boolean; nonce: string | null }

/**
 * Lo que la app necesita de Google. La implementación real usa la librería oficial; las pruebas
 * inyectan una falsa (createApp({ google })) sin tocar la red.
 */
export type GoogleVerifier = {
  authorizationUrl(input: { state: string; codeChallenge: string; nonce: string }): string
  exchange(input: { code: string; codeVerifier: string }): Promise<GoogleIdentity>
}

/** Verificador real con las variables de entorno. null si el inicio con Google está apagado. */
export function googleVerifierFromConfig(): GoogleVerifier | null {
  const { enabled, clientId, clientSecret, redirectUri } = config.google
  if (!enabled || !clientId || !clientSecret || !redirectUri) return null
  const client = new OAuth2Client({ clientId, clientSecret, redirectUri })
  return {
    authorizationUrl({ state, codeChallenge, nonce }) {
      const url = new URL(
        client.generateAuthUrl({
          access_type: 'online',
          response_type: 'code',
          scope: ['openid', 'email'],
          prompt: 'select_account',
          state,
          code_challenge: codeChallenge,
          code_challenge_method: CodeChallengeMethod.S256,
        }),
      )
      // generateAuthUrl no acepta nonce: se agrega a la URL. Google lo devuelve dentro del id_token.
      url.searchParams.set('nonce', nonce)
      return url.toString()
    },
    async exchange({ code, codeVerifier }) {
      const { tokens } = await client.getToken({ code, codeVerifier })
      if (!tokens.id_token) throw new Error('Google no devolvió el id_token')
      // verifyIdToken comprueba la firma (certificados de Google), el emisor, la audiencia y la vigencia.
      const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: clientId })
      const payload = ticket.getPayload()
      if (!payload?.sub || !payload.email) throw new Error('El id_token no trae sub ni correo')
      return {
        sub: payload.sub,
        email: payload.email,
        emailVerified: payload.email_verified === true,
        nonce: typeof payload.nonce === 'string' ? payload.nonce : null,
      }
    },
  }
}

let verifier: GoogleVerifier | null = googleVerifierFromConfig()

/** Cambia el verificador en uso (createApp lo usa para las pruebas). */
export function useGoogleVerifier(next: GoogleVerifier | null): void {
  verifier = next
}

export const googleEnabled = () => verifier !== null

const sameHex = (a: string, b: string) => {
  const left = Buffer.from(a, 'hex')
  const right = Buffer.from(b, 'hex')
  return left.length === right.length && timingSafeEqual(left, right)
}

/** Paso 1: crea el intento (state, PKCE y nonce) y devuelve la dirección de Google. */
export async function startGoogleLogin(_req: Request, res: Response): Promise<string> {
  if (!verifier) throw new HttpError(404, 'Inicio con Google no disponible')
  const now = Date.now()
  const cookieId = randomBytes(32).toString('base64url')
  const state = randomBytes(32).toString('base64url')
  const nonce = randomBytes(32).toString('base64url')
  const codeVerifier = randomBytes(48).toString('base64url')
  const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url')
  await OauthFlow.create({
    cookieHash: sha256(cookieId),
    stateHash: sha256(state),
    codeVerifierSealed: sealSecret(codeVerifier),
    nonceSealed: sealSecret(nonce),
    expiresAt: new Date(now + OAUTH_TTL_MS),
    usedAt: null,
  })
  // Limpieza de intentos vencidos hace más de un día (la tabla no crece sin límite).
  await OauthFlow.destroy({ where: { expiresAt: { [Op.lt]: new Date(now - 24 * 3_600_000) } } })
  setOauthCookie(res, cookieId, new Date(now + OAUTH_TTL_MS))
  return verifier.authorizationUrl({ state, codeChallenge, nonce })
}

/** Cuentas de usuario con ese correo que pueden entrar con esta identidad de Google. */
async function accountsFor(identity: GoogleIdentity): Promise<{ userId: Id; tenantId: Id; tenantSlug: string; tenantName: string; email: string }[]> {
  const email = normalizeEmail(identity.email)
  const users = await User.findAll({
    attributes: ['id', 'tenantId', 'email', 'status', 'googleSub'],
    where: { email, status: 'active' },
    limit: MAX_TENANTS_PER_EMAIL,
  })
  // Una cuenta ya vinculada a otra cuenta de Google no se abre con esta (un correo reasignado no hereda la cuenta).
  const linkable = users.filter((user) => !user.googleSub || user.googleSub === identity.sub)
  if (!linkable.length) return []
  const tenants = await Tenant.findAll({
    where: { id: linkable.map((user) => user.tenantId), status: { [Op.in]: ['trial', 'active'] } },
  })
  const byId = new Map(tenants.map((tenant) => [String(tenant.id), tenant]))
  const found = []
  for (const user of linkable) {
    const tenant = byId.get(String(user.tenantId))
    if (!tenant) continue
    if (await SecurityBlock.isUserBlocked('user', user.id)) continue
    found.push({ userId: user.id, tenantId: user.tenantId, tenantSlug: tenant.slug, tenantName: tenant.name, email: user.email })
  }
  return found
}

/** Envía el código de 6 dígitos al correo de la cuenta y deja el paso en la cookie. */
async function sendCodeFor(res: Response, account: { userId: Id; tenantId: Id; email: string }, sub: string): Promise<void> {
  const code = newEmailCode()
  const { token, row } = await createChallenge({
    purpose: 'google_code',
    subjectKind: 'user',
    subjectId: account.userId,
    tenantId: account.tenantId,
    data: { sub, email: account.email },
    ttlMs: CODE_TTL_MS,
    code,
  })
  setChallenge(res, token, row)
  void sendMail(codeMail(code, account.email))
}

function codeMail(code: string, to: string) {
  return {
    to,
    subject: 'Su código para ingresar a BVA',
    text: [
      'Hola:',
      '',
      `Su código para ingresar con Google es: ${code}`,
      `Vence en ${CODE_TTL_MS / 60_000} minutos y solo sirve una vez. No lo comparta con nadie: el equipo de BVA nunca se lo pedirá.`,
      '',
      'Si usted no intentó ingresar, ignore este correo: nadie entra sin este código.',
      '',
      'BVA Business Solutions',
    ].join('\n'),
  }
}

/**
 * Paso 2 (vuelta de Google): valida el `state` contra la cookie, canjea el código, verifica el id_token
 * y el nonce, y decide: una empresa → pide código por correo; varias → pide elegir. Devuelve el resultado
 * que ve la página ('code' | 'choose' | 'error'); nunca abre sesión por sí solo.
 */
export async function finishGoogleLogin(req: Request, res: Response, query: { code?: unknown; state?: unknown; error?: unknown }): Promise<'code' | 'choose' | 'error'> {
  const cookieId = parseCookies(req.headers.cookie)[OAUTH_COOKIE]
  clearOauthCookie(res)
  if (!verifier || !cookieId || query.error || typeof query.code !== 'string' || typeof query.state !== 'string') return 'error'
  if (query.code.length > 2048 || query.state.length > 256) return 'error'

  const flow = await OauthFlow.findOne({ where: { cookieHash: sha256(cookieId), usedAt: null, expiresAt: { [Op.gt]: new Date() } } })
  if (!flow) return 'error'
  // Un intento sirve una sola vez, también cuando el state no coincide: cualquier vuelta lo gasta,
  // así nadie puede seguir probando valores contra un mismo intento. Si dos vueltas llegan a la vez, solo una avanza.
  const [claimed] = await OauthFlow.update({ usedAt: new Date() }, { where: { id: flow.id, usedAt: null } })
  if (claimed !== 1 || !sameHex(flow.stateHash, sha256(query.state))) return 'error'

  let identity: GoogleIdentity
  try {
    identity = await verifier.exchange({ code: query.code, codeVerifier: openSecret(flow.codeVerifierSealed) })
  } catch {
    return 'error'
  }
  if (!identity.emailVerified || identity.nonce !== openSecret(flow.nonceSealed)) return 'error'

  const accounts = await accountsFor(identity)
  if (accounts.length === 0) {
    await AuditLog.record(anonymousContext(req, normalizeEmail(identity.email)), { action: 'auth.google.no_account', metadata: { email: normalizeEmail(identity.email) } })
    return 'error'
  }
  if (accounts.length > 1) {
    const { token, row } = await createChallenge({
      purpose: 'google_choose',
      data: { sub: identity.sub, email: normalizeEmail(identity.email), options: accounts.map((a) => ({ userId: a.userId, tenantId: a.tenantId, slug: a.tenantSlug, name: a.tenantName })) },
      ttlMs: CODE_TTL_MS,
    })
    setChallenge(res, token, row)
    return 'choose'
  }
  await sendCodeFor(res, accounts[0]!, identity.sub)
  return 'code'
}

/** Paso intermedio para la página: qué falta (elegir empresa o código) y datos que se pueden mostrar. */
export async function pendingGoogleStep(req: Request) {
  const row = await currentChallenge(req, ['google_choose', 'google_code'])
  if (!row) return null
  const data = readChallengeData<{ email: string; options?: { slug: string; name: string }[] }>(row)
  if (!data) return null
  if (row.purpose === 'google_choose') {
    return { step: 'choose' as const, email: maskEmail(data.email), tenants: (data.options ?? []).map((o) => ({ slug: o.slug, name: o.name })) }
  }
  const wait = row.lastSentAt ? Math.max(0, RESEND_COOLDOWN_MS - (Date.now() - row.lastSentAt.getTime())) : 0
  return { step: 'code' as const, email: maskEmail(data.email), resendInSeconds: Math.ceil(wait / 1000), resendsLeft: MAX_RESENDS - row.resends }
}

/** Paso 3 (si hay varias empresas): la persona elige una. Se envía el código a su correo. */
export async function chooseGoogleTenant(req: Request, res: Response, tenantSlug: string): Promise<void> {
  const row = await currentChallenge(req, ['google_choose'])
  const data = row ? readChallengeData<{ sub: string; email: string; options: { userId: Id; tenantId: Id; slug: string }[] }>(row) : null
  const option = data?.options.find((o) => o.slug === tenantSlug)
  if (!row || !data) throw new HttpError(401, GOOGLE_FAILED)
  if (!option) {
    const { exhausted } = await registerAttempt(row)
    if (exhausted) clearChallenge(res)
    throw new HttpError(400, 'Elija una empresa de la lista')
  }
  if (!(await consumeChallenge(row))) throw new HttpError(401, GOOGLE_FAILED)
  clearChallenge(res)
  await sendCodeFor(res, { userId: option.userId, tenantId: option.tenantId, email: data.email }, data.sub)
}

/** Reenvía el código (pausa y tope de envíos). Devuelve el motivo si no se puede todavía. */
export async function resendGoogleCode(req: Request): Promise<'ok' | 'wait' | 'limit' | 'none'> {
  const row = await currentChallenge(req, ['google_code'])
  const data = row ? readChallengeData<{ email: string }>(row) : null
  if (!row || !data) return 'none'
  const code = newEmailCode()
  const result = await rotateCode(row, code)
  if (result === 'ok') void sendMail(codeMail(code, data.email))
  return result
}

/** Paso final: el código de correo. Aquí sí se abre la sesión de la empresa. */
export async function verifyGoogleCode(req: Request, res: Response, code: string) {
  const row = await currentChallenge(req, ['google_code'])
  const data = row ? readChallengeData<{ sub: string; email: string }>(row) : null
  if (!row || !data || row.subjectId == null || row.tenantId == null) throw new HttpError(401, GOOGLE_FAILED)

  if (!codeMatches(row, code)) {
    const failed = await registerAttempt(row)
    await recordLoginFailure(req, googleFailureInput(row, data.email))
    if (failed.exhausted) clearChallenge(res)
    throw new HttpError(401, GOOGLE_FAILED)
  }

  // googleSub no entra en la consulta normal: aquí hace falta para comprobar el vínculo.
  const user = await User.findOne({ attributes: { include: ['googleSub'] }, where: { id: row.subjectId, tenantId: row.tenantId } })
  const tenant = user ? await Tenant.findByPk(row.tenantId) : null
  const usable =
    user && user.status === 'active' && tenant && (tenant.status === 'trial' || tenant.status === 'active') &&
    (!user.googleSub || user.googleSub === data.sub) && !(await SecurityBlock.isUserBlocked('user', user.id))
  if (!user || !usable || !(await consumeChallenge(row))) throw new HttpError(401, GOOGLE_FAILED)

  // Primer ingreso con Google: la cuenta queda vinculada a ese `sub` (solo si todavía no lo estaba).
  if (!user.googleSub) await User.update({ googleSub: data.sub }, { where: { id: user.id, googleSub: null } })
  clearChallenge(res)
  const session = await completeLogin(
    req,
    res,
    { kind: 'user', tenantId: user.tenantId, identifier: user.email, account: { id: user.id, role: user.role, label: user.email } },
    'google',
  )
  user.lastLoginAt = new Date()
  await user.save()
  return { user, session }
}

function googleFailureInput(row: LoginChallenge, email: string): LoginInput {
  return {
    kind: 'user',
    tenantId: row.tenantId,
    identifier: email,
    password: undefined,
    // Solo importan el id (para el bloqueo y la bitácora); la contraseña no interviene en este paso.
    account: row.subjectId == null ? null : { id: row.subjectId, active: true, role: 'agent', label: email },
  }
}
