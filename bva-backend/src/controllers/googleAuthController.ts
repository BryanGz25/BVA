import type { Request, Response } from 'express'
import { config } from '../config/env.js'
import { HttpError } from '../utils/httpError.js'
import { validated, validatedQuery } from '../middlewares/validateRequest.js'
import { appUrl } from '../services/mailer.js'
import {
  chooseGoogleTenant,
  finishGoogleLogin,
  GOOGLE_FAILED,
  pendingGoogleStep,
  resendGoogleCode,
  startGoogleLogin,
  verifyGoogleCode,
} from '../services/googleLogin.js'
import type { emailCodeSchema, googleCallbackSchema, googleChooseSchema } from '../validators/auth.js'

/** GET /api/auth/google/start — redirige a Google con state, PKCE y nonce. */
export async function startGoogle(req: Request, res: Response): Promise<void> {
  res.redirect(await startGoogleLogin(req, res))
}

/**
 * GET /api/auth/google/callback — vuelta de Google. Nunca muestra detalles: devuelve a la web con
 * el resultado (código, elegir empresa o error) y la web sigue el paso.
 */
export async function googleCallback(req: Request, res: Response): Promise<void> {
  const outcome = await finishGoogleLogin(req, res, validatedQuery<typeof googleCallbackSchema>(res))
  res.redirect(`${appUrl}/ingresar?google=${outcome}`)
}

/** GET /api/auth/google/pending — en qué paso va el ingreso con Google (para la página). */
export async function googlePending(req: Request, res: Response): Promise<void> {
  const step = await pendingGoogleStep(req)
  if (!step) throw new HttpError(404, GOOGLE_FAILED)
  res.json(step)
}

/** POST /api/auth/google/choose  { tenantSlug } — elegir la empresa cuando el correo tiene varias. */
export async function googleChoose(req: Request, res: Response): Promise<void> {
  const { tenantSlug } = validated<typeof googleChooseSchema>(res)
  await chooseGoogleTenant(req, res, tenantSlug)
  res.json({ step: 'code' })
}

/** POST /api/auth/google/verify  { code } — código del correo: abre la sesión de la empresa. */
export async function googleVerify(req: Request, res: Response): Promise<void> {
  const { code } = validated<typeof emailCodeSchema>(res)
  const { user } = await verifyGoogleCode(req, res, code)
  res.json({ kind: 'user', user: user.toPublic(), session: { idleMinutes: config.session.idleMs / 60_000 } })
}

/** POST /api/auth/google/resend — otro código, con pausa y tope. */
export async function googleResend(req: Request, res: Response): Promise<void> {
  const result = await resendGoogleCode(req)
  if (result === 'none') throw new HttpError(401, GOOGLE_FAILED)
  if (result === 'wait') throw new HttpError(429, 'Espere un minuto antes de pedir otro código.')
  if (result === 'limit') throw new HttpError(429, 'Ya pidió varios códigos. Vuelva a empezar el ingreso con Google.')
  res.status(204).end()
}
