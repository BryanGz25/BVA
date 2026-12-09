import type { WritableSignal } from '@angular/core'
import { HttpError } from '../services/authService'

export type LoginStatus = 'idle' | 'sending' | 'ok' | 'error'

/** Estado y mensaje del formulario de ingreso: lo comparten los pasos (contraseña, segundo factor y Google). */
export type LoginUi = { status: WritableSignal<LoginStatus>; message: WritableSignal<string> }

/** Texto de un error de red según su causa: 429 = demasiados intentos; 401/400 = código mal; lo demás = sin conexión. */
export function failureText(error: unknown, texts: { invalid: string; tooMany: string; network: string }): string {
  if (error instanceof HttpError) return error.status === 429 ? texts.tooMany : texts.invalid
  return texts.network
}
