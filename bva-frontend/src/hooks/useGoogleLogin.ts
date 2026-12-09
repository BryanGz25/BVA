import { DestroyRef, effect, inject, signal } from '@angular/core'
import {
  HttpError,
  cancelLoginStep,
  chooseGoogleTenant,
  fetchAuthMethods,
  fetchGooglePending,
  googleStartUrl,
  resendGoogleCode,
  verifyGoogleCode,
} from '../services/authService'
import { login } from '../content/es'
import { EXTERNAL_NAVIGATION } from '../context/externalNavigation'
import { digitsOnly } from '../utils/totpDisplay'
import { IS_BROWSER } from '../utils/browser'
import { failureText, type LoginUi } from './loginUi'

const text = login.google

/** choose = elegir negocio (el correo está en varios); code = código que llegó al correo. */
export type GoogleStage = 'off' | 'choose' | 'code'
/** Lo que la API deja en la dirección al volver de Google (?google=…). */
export type GoogleOutcome = 'code' | 'choose' | 'error'

/**
 * «Continuar con Google». Google confirma quién es; después, SIEMPRE, un código de 6 dígitos que llega al
 * correo de la cuenta. La sesión se abre solo con ese código. El botón solo aparece si la API tiene
 * Google configurado; si la consulta falla, queda oculto y la contraseña sigue sirviendo.
 */
export function useGoogleLogin(ui: LoginUi, { onSignedIn, onLeft }: { onSignedIn: () => void; onLeft: () => void }) {
  const enabled = signal(false)
  const stage = signal<GoogleStage>('off')
  const email = signal('')
  const tenants = signal<{ slug: string; name: string }[]>([])
  const code = signal('')
  const resendIn = signal(0)
  const resendsLeft = signal(0)
  const goTo = inject(EXTERNAL_NAVIGATION)
  let timer: number | undefined

  inject(DestroyRef).onDestroy(() => IS_BROWSER && window.clearInterval(timer))

  // Pregunta qué formas de ingreso hay. Solo en el navegador: el servidor no tiene a quién preguntarle.
  effect((onCleanup) => {
    if (!IS_BROWSER) return
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    void fetchAuthMethods(controller.signal).then((methods) => !controller.signal.aborted && enabled.set(methods.google))
  })

  const countdown = (seconds: number) => {
    window.clearInterval(timer)
    resendIn.set(seconds)
    if (seconds <= 0) return
    timer = window.setInterval(() => {
      resendIn.update((left) => Math.max(0, left - 1))
      if (resendIn() <= 0) window.clearInterval(timer)
    }, 1000)
  }

  /** Lleva a la persona a Google (la API redirige). */
  const start = () => goTo(googleStartUrl())

  /** Al volver de Google la dirección trae el resultado; se pregunta a la API en qué paso quedó. */
  const resume = async (outcome: GoogleOutcome) => {
    if (outcome === 'error') {
      ui.status.set('error')
      ui.message.set(text.failed)
      return
    }
    try {
      const pending = await fetchGooglePending()
      email.set(pending.email)
      if (pending.step === 'choose') {
        tenants.set(pending.tenants)
        stage.set('choose')
      } else {
        stage.set('code')
        resendsLeft.set(pending.resendsLeft)
        countdown(pending.resendInSeconds)
      }
      ui.status.set('idle')
      ui.message.set('')
    } catch {
      ui.status.set('error')
      ui.message.set(text.failed)
    }
  }

  const choose = async (slug: string) => {
    ui.status.set('sending')
    try {
      await chooseGoogleTenant(slug)
      await resume('code')
    } catch (error) {
      ui.status.set('error')
      ui.message.set(failureText(error, { invalid: text.failed, tooMany: text.tooMany, network: text.network }))
    }
  }

  const setCode = (value: string) => {
    code.set(digitsOnly(value))
    ui.status.update((current) => (current === 'error' ? 'idle' : current))
  }

  const submit = async (event: Event) => {
    event.preventDefault()
    if (code().length !== 6 || ui.status() === 'sending') return
    ui.status.set('sending')
    ui.message.set('')
    try {
      await verifyGoogleCode(code())
      onSignedIn()
    } catch (error) {
      ui.status.set('error')
      ui.message.set(failureText(error, { invalid: text.invalid, tooMany: text.tooMany, network: text.network }))
    }
  }

  const resend = async () => {
    if (resendIn() > 0 || resendsLeft() <= 0) return
    try {
      await resendGoogleCode()
      resendsLeft.update((left) => left - 1)
      countdown(60)
      code.set('')
      ui.status.set('idle')
      ui.message.set(text.resent)
    } catch (error) {
      ui.status.set('error')
      ui.message.set(error instanceof HttpError && error.status === 429 ? text.resendLimit : text.network)
    }
  }

  /** Vuelve a la contraseña. El servidor invalida el paso pendiente. */
  const cancel = async () => {
    try {
      await cancelLoginStep()
    } catch {
      // El paso vence solo; la persona no debe quedar atrapada si no hay conexión.
    }
    stage.set('off')
    code.set('')
    email.set('')
    tenants.set([])
    countdown(0)
    ui.status.set('idle')
    ui.message.set('')
    onLeft()
  }

  return { enabled, stage, email, tenants, code, resendIn, resendsLeft, start, resume, choose, setCode, submit, resend, cancel }
}

export type GoogleLoginApi = ReturnType<typeof useGoogleLogin>
