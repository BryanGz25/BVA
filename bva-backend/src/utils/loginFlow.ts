import type { Request, Response } from 'express'
import { config } from '../config/env.js'
import { AuditLog, LoginAttempt, SecurityBlock, type SubjectKind } from '../models/security.js'
import type { Id } from '../models/shared.js'
import { HttpError } from './httpError.js'
import { clientIp } from './clientIp.js'
import { matchesPassword } from './password.js'
import { startSession } from './session.js'
import type { Session } from '../models/security.js'

/** Mismo mensaje para todo fallo: no revela si existe la cuenta, si la clave era otra o si está bloqueada. */
export const LOGIN_FAILED = 'No fue posible iniciar sesión. Revise sus datos o contacte al administrador.'

export type LoginAccount = {
  id: Id
  /** Hash bcrypt: solo hace falta cuando se valida la contraseña (no en el inicio con Google). */
  passwordHash?: string
  active: boolean
  role: string
  label: string
}

export type LoginInput = {
  kind: SubjectKind
  tenantId: Id | null
  /** Correo escrito por la persona (puede no existir). */
  identifier: string
  /** Cuenta encontrada, o null si el correo (o el negocio) no existe. */
  account: LoginAccount | null
  password: unknown
}

/** Quién intenta entrar antes de tener sesión (para la bitácora y los bloqueos). */
export const anonymousContext = (req: Request, label: string) => ({
  actorKind: 'anonymous' as const,
  actorId: null,
  actorLabel: label,
  ip: clientIp(req),
  userAgent: req.get('user-agent') ?? null,
})

/** Registra un fallo (intento, bitácora y bloqueos por cuenta o IP). Lo usa todo ingreso que falla. */
export async function recordLoginFailure(req: Request, input: LoginInput): Promise<void> {
  const ip = clientIp(req)
  const { kind, tenantId, account, identifier } = input
  const label = identifier.slice(0, 254)
  await LoginAttempt.create({
    kind,
    tenantId,
    subjectId: account?.id ?? null,
    identifier: label,
    ip,
    userAgent: req.get('user-agent')?.slice(0, 200) ?? null,
    success: false,
  })
  const context = anonymousContext(req, label)
  await AuditLog.record(context, {
    action: 'auth.login.failed',
    tenantId,
    entityType: account ? kind : null,
    entityId: account?.id ?? null,
    metadata: { identifier: label },
  })

  // Bloqueo de la cuenta: solo cuentas reales (así no se llena la tabla con correos inventados).
  if (account && (await LoginAttempt.countFailures({ kind, subjectId: account.id })) >= config.lockout.maxFailsPerUser) {
    const created = await SecurityBlock.blockUser(kind, account.id, account.label, 'Demasiados intentos fallidos')
    if (created) {
      await AuditLog.record(context, { action: 'security.block.user', tenantId, entityType: kind, entityId: account.id })
    }
  }
  // Bloqueo de la IP: suma los fallos de cualquier cuenta o correo inventado desde esa IP.
  if ((await LoginAttempt.countFailures({ ip })) >= config.lockout.maxFailsPerIp) {
    if (await SecurityBlock.blockIp(ip, 'Demasiados intentos fallidos desde esta IP')) {
      await AuditLog.record(context, { action: 'security.block.ip', entityType: 'ip', entityId: ip, metadata: { ip } })
    }
  }
}

/** Rechaza un ingreso con varias cuentas posibles: el fallo cuenta para cada una (y para la IP). */
export async function rejectLogin(req: Request, inputs: LoginInput[]): Promise<never> {
  for (const input of inputs) await recordLoginFailure(req, input)
  throw new HttpError(401, LOGIN_FAILED)
}

/**
 * Valida la contraseña y el estado de la cuenta (activa, sin bloqueo). Todo fallo se registra y lanza
 * el mismo 401. Devuelve la cuenta validada: el paso siguiente decide si abre sesión ya o pide otro factor.
 */
export async function verifyCredentials(req: Request, input: LoginInput): Promise<LoginAccount> {
  const { kind, account, password } = input
  // Siempre se compara contra un hash (el de relleno si no hay cuenta): el tiempo es parejo.
  const matched = await matchesPassword(account?.passwordHash, password)
  const blocked = account ? await SecurityBlock.isUserBlocked(kind, account.id) : false
  if (!account || !matched || !account.active || blocked) {
    await recordLoginFailure(req, input)
    throw new HttpError(401, LOGIN_FAILED)
  }
  return account
}

/**
 * Abre la sesión de una cuenta ya verificada: cookie, registro de acceso, reinicio de fallos y bitácora.
 * `method` queda en la bitácora (password, google, totp…) para saber cómo entró.
 */
/** Cuenta ya verificada por cualquier factor: solo hacen falta sus datos de sesión, no el hash. */
export type VerifiedAccount = Pick<LoginAccount, 'id' | 'role' | 'label'>

export async function completeLogin(
  req: Request,
  res: Response,
  input: { kind: SubjectKind; tenantId: Id | null; identifier: string; account: VerifiedAccount },
  method: 'password' | 'google' | 'totp' | 'recovery_code' = 'password',
): Promise<Session> {
  const { kind, tenantId, account, identifier } = input
  const session = await startSession(req, res, { kind, id: account.id, tenantId, role: account.role })
  await LoginAttempt.create({
    kind,
    tenantId,
    subjectId: account.id,
    identifier: identifier.slice(0, 254),
    ip: clientIp(req),
    userAgent: req.get('user-agent')?.slice(0, 200) ?? null,
    success: true,
  })
  await LoginAttempt.resetFailures({ kind, subjectId: account.id })
  await AuditLog.record(
    { ...anonymousContext(req, account.label), actorKind: kind, actorId: account.id },
    { action: 'auth.login.success', tenantId, entityType: kind, entityId: account.id, metadata: { method } },
  )
  return session
}

/**
 * Valida la contraseña, aplica los bloqueos, crea la sesión y entrega la cookie.
 * Lanza 401 con un mensaje único en cualquier fallo. Devuelve la sesión si todo salió bien.
 */
export async function loginWithPassword(req: Request, res: Response, input: LoginInput): Promise<Session> {
  const account = await verifyCredentials(req, input)
  return completeLogin(req, res, { ...input, account })
}
