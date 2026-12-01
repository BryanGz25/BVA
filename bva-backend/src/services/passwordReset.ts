import { createHash, randomBytes } from 'node:crypto'
import { Op, type Transaction } from 'sequelize'
import { PasswordResetToken } from '../models/account.js'
import type { Id } from '../models/shared.js'
import { appUrl, sendMail } from './mailer.js'

/** Vigencia del enlace: 30 minutos (RF-04). */
export const RESET_TTL_MS = 30 * 60_000
/** Máximo de enlaces por usuario en la ventana de vigencia (frena el envío masivo de correos). */
const MAX_ACTIVE_PER_USER = 3

/** SHA-256 del token: lo único que se guarda. Un token de 256 bits no necesita sal ni bcrypt. */
export const hashResetToken = (token: string) => createHash('sha256').update(token, 'utf8').digest('hex')

/** Formato del token del enlace (43 caracteres base64url). Lo demás se rechaza sin tocar la base. */
export const isResetTokenShape = (value: unknown): value is string => typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value)

type Target = { tenantId: Id; userId: Id; email: string; fullName: string; tenantSlug: string; tenantName: string }

/**
 * Crea un enlace de un solo uso y lo envía por correo. Devuelve false si el usuario ya pidió
 * demasiados en la última media hora (no se envía otro). El token en claro solo existe en el correo.
 */
export async function issuePasswordReset(
  target: Target,
  { requestedBy = null, ip = null, transaction }: { requestedBy?: Id | null; ip?: string | null; transaction?: Transaction } = {},
): Promise<boolean> {
  const now = Date.now()
  const recent = await PasswordResetToken.count({
    where: { userId: target.userId, createdAt: { [Op.gt]: new Date(now - RESET_TTL_MS) } },
    transaction,
  })
  if (recent >= MAX_ACTIVE_PER_USER) return false

  const token = randomBytes(32).toString('base64url')
  await PasswordResetToken.create(
    { tenantId: target.tenantId, userId: target.userId, tokenHash: hashResetToken(token), expiresAt: new Date(now + RESET_TTL_MS), requestedBy, ip },
    { transaction },
  )
  const link = `${appUrl}/restablecer?token=${token}`
  const mail = {
    to: target.email,
    subject: 'Restablecer su contraseña de BVA',
    text: [
      `Hola, ${target.fullName}:`,
      '',
      `Recibimos una solicitud para restablecer la contraseña de su cuenta en ${target.tenantName} (${target.tenantSlug}).`,
      'Abra este enlace para elegir una contraseña nueva. Vence en 30 minutos y solo funciona una vez:',
      '',
      link,
      '',
      'Si usted no lo pidió, ignore este correo: su contraseña actual sigue funcionando.',
      '',
      'BVA Business Solutions',
    ].join('\n'),
  }
  // El correo sale solo si el token quedó guardado.
  if (transaction) transaction.afterCommit(() => void sendMail(mail))
  else void sendMail(mail)
  return true
}
