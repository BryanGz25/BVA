import { Op } from 'sequelize'
import { config } from '../../src/config/env.js'
import type { SuperAdmin } from '../../src/models/SuperAdmin.js'
import { sealSecret } from '../../src/utils/secretBox.js'
import { codeForStep, stepAt } from '../../src/utils/totp.js'

/** Secreto TOTP fijo de las pruebas (20 bytes en base32). */
export const TEST_TOTP = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'

/**
 * Super administrador con el segundo factor ya configurado, como uno que terminó la configuración
 * la primera vez. Así las pruebas no dependen del paso de enrolamiento.
 */
export async function createEnrolledAdmin(
  model: typeof SuperAdmin,
  input: { email: string; password: string; fullName: string },
): Promise<SuperAdmin> {
  const admin = await model.createAdmin(input, { rounds: 4 })
  await model.update({ totpSecretSealed: sealSecret(TEST_TOTP), totpEnabledAt: new Date() }, { where: { id: admin.id } })
  return model.findByPk(admin.id) as Promise<SuperAdmin>
}

/** Respuesta mínima que necesita el helper: `cookies` trae todas las cabeceras Set-Cookie. */
export type Reply = { status: number; body: any; cookies: string[] }
type Post = (path: string, options: { body?: unknown; ip?: string; cookie?: string | null }) => Promise<Reply>

/**
 * Ingreso completo del super administrador: contraseña (primer paso) y código de la app (segundo).
 * Devuelve la respuesta del segundo paso, que es la que abre la sesión. Después borra el último paso
 * usado para poder entrar varias veces dentro del mismo intervalo de 30 s (la protección contra
 * reutilización tiene sus propias pruebas).
 */
export async function fullAdminLogin(
  model: typeof SuperAdmin,
  post: Post,
  credentials: { email: string; password: string },
  ip?: string,
): Promise<Reply & { cookie: string | null; setCookie: string | null }> {
  const first = await post('/admin/auth/login', { body: credentials, ip })
  if (first.status !== 200 || first.body?.kind !== 'mfa') throw new Error(`se esperaba el segundo factor: ${JSON.stringify(first.body)}`)
  // El paso intermedio viaja en su propia cookie (bva_mfa), no en la de sesión.
  const challenge = first.cookies.find((c) => c.startsWith('bva_mfa='))?.split(';')[0] ?? null
  if (!challenge) throw new Error('el segundo factor no entregó su cookie')
  const code = codeForStep(TEST_TOTP, stepAt(Date.now()))
  const forget = () => model.update({ totpLastStep: null }, { where: { totpLastStep: { [Op.ne]: null } } })
  await forget() // otra prueba pudo usar ya el código de este intervalo de 30 s
  const second = await post('/admin/auth/mfa', { body: { code }, ip, cookie: challenge })
  await forget()
  // La cookie de sesión, como la leen las pruebas: el par nombre=valor y la cabecera completa.
  const setCookie = second.cookies.find((c) => c.startsWith(`${config.session.cookieName}=`)) ?? null
  return { ...second, setCookie, cookie: setCookie ? setCookie.split(';')[0]! : null }
}
