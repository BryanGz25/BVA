import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { LoginChallenge, MfaRecoveryCode } from '../models/authFlows.js'
import { SuperAdmin } from '../models/SuperAdmin.js'
import { AuditLog, Session, SecurityBlock } from '../models/security.js'
import { HttpError } from '../utils/httpError.js'
import { config } from '../config/env.js'
import { completeLogin, recordLoginFailure, anonymousContext, type LoginAccount, type LoginInput } from '../utils/loginFlow.js'
import { matchesPassword } from '../utils/password.js'
import { hashRecoveryCode, isRecoveryCodeShape, newRecoveryCode, RECOVERY_CODE_COUNT } from '../utils/recoveryCodes.js'
import { openSecret, sealSecret } from '../utils/secretBox.js'
import { matchTotp, newTotpSecret, otpauthUri } from '../utils/totp.js'
import { appUrl, sendMail } from './mailer.js'
import {
  clearChallenge,
  consumeChallenge,
  createChallenge,
  currentChallenge,
  registerAttempt,
  setChallenge,
  TOTP_TTL_MS,
} from './loginChallenges.js'

/** Mismo mensaje para todo fallo del segundo factor: no revela si el paso existe, venció o el código era otro. */
export const SECOND_FACTOR_FAILED = 'El código no es válido o ya venció. Vuelva a iniciar sesión.'
const ISSUER = 'BVA Business Solutions'

export type AdminLoginStep = { kind: 'mfa'; method: 'totp' } | { kind: 'mfa_setup' } | { kind: 'admin' }

const accountOf = (admin: SuperAdmin): LoginAccount => ({
  id: admin.id,
  passwordHash: admin.passwordHash,
  active: admin.status === 'active',
  role: 'super_admin',
  label: admin.email,
})

const inputOf = (admin: SuperAdmin): LoginInput => ({
  kind: 'super_admin',
  tenantId: null,
  identifier: admin.email,
  password: undefined,
  account: accountOf(admin),
})

/** La contraseña ya es correcta: no se abre sesión. Se pide el segundo factor (o se configura por primera vez). */
export async function beginAdminLogin(req: Request, res: Response, admin: SuperAdmin): Promise<AdminLoginStep> {
  if (config.devSkipAdminMfa) {
    // Solo en la computadora de desarrollo (utils/devAdminLogin.ts): la contraseña ya pasó por verifyCredentials.
    await completeLogin(req, res, { ...inputOf(admin), account: accountOf(admin) }, 'password')
    admin.lastLoginAt = new Date()
    await admin.save()
    return { kind: 'admin' }
  }
  if (admin.totpEnabledAt) {
    const { token, row } = await createChallenge({ purpose: 'admin_totp', subjectKind: 'super_admin', subjectId: admin.id, ttlMs: TOTP_TTL_MS })
    setChallenge(res, token, row)
    await AuditLog.record(
      { ...anonymousContext(req, admin.email), actorKind: 'super_admin', actorId: admin.id },
      { action: 'auth.mfa.challenge', entityType: 'super_admin', entityId: admin.id },
    )
    return { kind: 'mfa', method: 'totp' }
  }
  // Sin segundo factor no hay sesión: el super administrador debe configurar la app autenticadora ya.
  const { token, row } = await createChallenge({ purpose: 'admin_setup', subjectKind: 'super_admin', subjectId: admin.id, ttlMs: TOTP_TTL_MS })
  setChallenge(res, token, row)
  return { kind: 'mfa_setup' }
}

/** Carga al super administrador del paso y comprueba que siga pudiendo entrar. */
async function adminOfChallenge(subjectId: string | number | null): Promise<SuperAdmin | null> {
  if (subjectId == null) return null
  const admin = await SuperAdmin.scope('withPassword').findByPk(subjectId)
  if (!admin || admin.status !== 'active') return null
  if (await SecurityBlock.isUserBlocked('super_admin', admin.id)) return null
  return admin
}

/** Consume un código de recuperación (una sola vez). Devuelve true si era válido y no usado. */
async function consumeRecoveryCode(adminId: string | number, code: string): Promise<boolean> {
  const [changed] = await MfaRecoveryCode.update(
    { usedAt: new Date() },
    { where: { superAdminId: adminId, codeHash: hashRecoveryCode(code), usedAt: null } },
  )
  return changed === 1
}

/**
 * Claim atómico del paso TOTP: el código de 30 s solo vale una vez. Devuelve false si ya se usó
 * (o si otra petición lo acaba de usar).
 */
async function claimTotpStep(admin: SuperAdmin, step: number): Promise<boolean> {
  const [changed] = await SuperAdmin.update(
    { totpLastStep: step },
    { where: { id: admin.id, [Op.or]: [{ totpLastStep: null }, { totpLastStep: { [Op.lt]: step } }] } },
  )
  return changed === 1
}

/** Lo que cuenta como un intento fallido del segundo factor: bitácora, bloqueo por cuenta y paso. */
async function failSecondFactor(req: Request, admin: SuperAdmin, row: LoginChallenge): Promise<never> {
  await recordLoginFailure(req, inputOf(admin))
  await registerAttempt(row)
  throw new HttpError(401, SECOND_FACTOR_FAILED)
}

async function recoveryNotice(admin: SuperAdmin, req: Request): Promise<void> {
  const when = new Date().toLocaleString('es-CR', { timeZone: 'America/Costa_Rica' })
  void sendMail({
    to: admin.email,
    subject: 'Se usó un código de recuperación de su cuenta de BVA',
    text: [
      `Hola, ${admin.fullName}:`,
      '',
      `Se usó uno de sus códigos de recuperación para entrar al panel de administración el ${when} desde la IP ${req.ip ?? 'desconocida'}.`,
      'Si fue usted, no hay que hacer nada más (cada código sirve una sola vez). Si no fue usted, cambie su contraseña y avise al equipo técnico de inmediato.',
      '',
      `Panel: ${appUrl}/admin`,
      '',
      'BVA Business Solutions',
    ].join('\n'),
  })
}

/**
 * Avisa que se activó la verificación en dos pasos. Mientras nadie la haya configurado, quien conozca
 * la contraseña podría hacerlo primero: este correo es la señal para la persona real.
 */
async function enrollmentNotice(admin: SuperAdmin, req: Request): Promise<void> {
  const when = new Date().toLocaleString('es-CR', { timeZone: 'America/Costa_Rica' })
  void sendMail({
    to: admin.email,
    subject: 'Se activó la verificación en dos pasos de su cuenta de BVA',
    text: [
      `Hola, ${admin.fullName}:`,
      '',
      `El ${when}, desde la IP ${req.ip ?? 'desconocida'}, se configuró la verificación en dos pasos de su cuenta de super administrador.`,
      'Si fue usted, no hay que hacer nada más. Guarde sus códigos de recuperación en un lugar seguro.',
      'Si NO fue usted, alguien conoce su contraseña: cámbiela y avise al equipo técnico de inmediato para quitar esa configuración.',
      '',
      'BVA Business Solutions',
    ].join('\n'),
  })
}

/** Paso final del ingreso del super administrador: código de la app o código de recuperación. */
export async function completeAdminChallenge(req: Request, res: Response, code: string): Promise<{ admin: SuperAdmin; session: Session }> {
  const row = await currentChallenge(req, ['admin_totp'])
  const admin = row ? await adminOfChallenge(row.subjectId) : null
  if (!row || !admin) throw new HttpError(401, SECOND_FACTOR_FAILED)
  if (!admin.totpSecretSealed) throw new HttpError(401, SECOND_FACTOR_FAILED)

  let method: 'totp' | 'recovery_code'
  if (isRecoveryCodeShape(code)) {
    if (!(await consumeRecoveryCode(admin.id, code))) await failSecondFactor(req, admin, row)
    method = 'recovery_code'
  } else {
    const step = matchTotp(openSecret(admin.totpSecretSealed), code, { lastStep: admin.totpLastStep ?? null })
    if (step === null || !(await claimTotpStep(admin, step))) await failSecondFactor(req, admin, row)
    method = 'totp'
  }

  if (!(await consumeChallenge(row))) throw new HttpError(401, SECOND_FACTOR_FAILED)
  clearChallenge(res)
  const session = await completeLogin(req, res, { ...inputOf(admin), account: accountOf(admin) }, method)
  if (method === 'recovery_code') void recoveryNotice(admin, req)
  admin.lastLoginAt = new Date()
  await admin.save()
  return { admin, session }
}

/** Configuración del segundo factor (paso de primera vez): genera el secreto y lo muestra para la app. */
export async function startAdminSetup(req: Request): Promise<{ secret: string; otpauthUrl: string }> {
  const row = await currentChallenge(req, ['admin_setup'])
  const admin = row ? await adminOfChallenge(row.subjectId) : null
  if (!row || !admin || admin.totpEnabledAt) throw new HttpError(401, SECOND_FACTOR_FAILED)
  const secret = newTotpSecret()
  await SuperAdmin.update({ totpSecretSealed: sealSecret(secret), totpLastStep: null }, { where: { id: admin.id } })
  return { secret, otpauthUrl: otpauthUri(secret, admin.email, ISSUER) }
}

/** Confirma el código de la app: activa el segundo factor, crea los códigos de recuperación y abre sesión. */
export async function confirmAdminSetup(
  req: Request,
  res: Response,
  code: string,
): Promise<{ admin: SuperAdmin; session: Session; recoveryCodes: string[] }> {
  const row = await currentChallenge(req, ['admin_setup'])
  const admin = row ? await adminOfChallenge(row.subjectId) : null
  if (!row || !admin || admin.totpEnabledAt || !admin.totpSecretSealed) throw new HttpError(401, SECOND_FACTOR_FAILED)

  const step = matchTotp(openSecret(admin.totpSecretSealed), code, { lastStep: null })
  if (step === null) {
    const { exhausted } = await registerAttempt(row)
    if (exhausted) clearChallenge(res)
    throw new HttpError(401, SECOND_FACTOR_FAILED)
  }
  if (!(await consumeChallenge(row))) throw new HttpError(401, SECOND_FACTOR_FAILED)

  const recoveryCodes = Array.from({ length: RECOVERY_CODE_COUNT }, newRecoveryCode)
  await SuperAdmin.sequelize!.transaction(async (transaction) => {
    const [changed] = await SuperAdmin.update(
      { totpEnabledAt: new Date(), totpLastStep: step },
      { where: { id: admin.id, totpEnabledAt: null }, transaction },
    )
    if (changed !== 1) throw new HttpError(409, 'El segundo factor ya estaba configurado')
    await MfaRecoveryCode.destroy({ where: { superAdminId: admin.id }, transaction })
    await MfaRecoveryCode.bulkCreate(
      recoveryCodes.map((item) => ({ superAdminId: admin.id, codeHash: hashRecoveryCode(item) })),
      { transaction },
    )
    await AuditLog.record(
      { ...anonymousContext(req, admin.email), actorKind: 'super_admin', actorId: admin.id },
      { action: 'auth.mfa.enabled', entityType: 'super_admin', entityId: admin.id },
      transaction,
    )
  })
  clearChallenge(res)
  const session = await completeLogin(req, res, { ...inputOf(admin), account: accountOf(admin) }, 'totp')
  void enrollmentNotice(admin, req)
  // Se vuelve a leer: la copia de arriba es de antes de activar el segundo factor y diría mfaEnabled: false.
  const fresh = (await SuperAdmin.findByPk(admin.id)) ?? admin
  fresh.lastLoginAt = new Date()
  await fresh.save()
  return { admin: fresh, session, recoveryCodes }
}

/**
 * Códigos nuevos para un super administrador con sesión. Pide la contraseña y un código de la app:
 * quien tiene la sesión robada no basta para regenerarlos. Los anteriores dejan de servir.
 */
export async function regenerateRecoveryCodes(req: Request, adminId: string | number, password: string, code: string): Promise<string[]> {
  const admin = await SuperAdmin.scope('withPassword').findByPk(adminId)
  if (!admin || !admin.totpSecretSealed || !admin.totpEnabledAt) throw new HttpError(403, 'Configure primero el segundo factor')
  const passwordOk = await matchesPassword(admin.passwordHash, password)
  const step = matchTotp(openSecret(admin.totpSecretSealed), code, { lastStep: admin.totpLastStep ?? null })
  if (!passwordOk || step === null || !(await claimTotpStep(admin, step))) {
    await recordLoginFailure(req, inputOf(admin))
    throw new HttpError(401, 'La contraseña o el código no son correctos')
  }
  const codes = Array.from({ length: RECOVERY_CODE_COUNT }, newRecoveryCode)
  await SuperAdmin.sequelize!.transaction(async (transaction) => {
    await MfaRecoveryCode.destroy({ where: { superAdminId: admin.id }, transaction })
    await MfaRecoveryCode.bulkCreate(
      codes.map((item) => ({ superAdminId: admin.id, codeHash: hashRecoveryCode(item) })),
      { transaction },
    )
    await AuditLog.record(
      { ...anonymousContext(req, admin.email), actorKind: 'super_admin', actorId: admin.id },
      { action: 'auth.mfa.recovery_regenerated', entityType: 'super_admin', entityId: admin.id },
      transaction,
    )
  })
  return codes
}

/** Quita el segundo factor de un super administrador (solo lo llama la herramienta de línea de comandos). */
export async function resetAdminMfa(adminId: string | number): Promise<void> {
  await SuperAdmin.sequelize!.transaction(async (transaction) => {
    await SuperAdmin.update({ totpSecretSealed: null, totpEnabledAt: null, totpLastStep: null }, { where: { id: adminId }, transaction })
    await MfaRecoveryCode.destroy({ where: { superAdminId: adminId }, transaction })
    await Session.revokeAllFor('super_admin', adminId, 'mfa_reset', { transaction })
  })
}
