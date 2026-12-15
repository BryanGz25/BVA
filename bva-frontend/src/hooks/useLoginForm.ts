import { DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core'
import { login, type LoginChoice } from '../services/authService'
import { login as text } from '../content/es'
import { PATHS } from '../routing/paths'
import { markSession } from '../utils/sessionStore'
import { useReducedMotion } from '../context/motion'
import { useLocation, useNavigate } from './useRouter'
import { IS_BROWSER } from '../utils/browser'
import { useGoogleLogin, type GoogleOutcome } from './useGoogleLogin'
import { useSecondFactor } from './useSecondFactor'
import { failureText, type LoginStatus } from './loginUi'

export type { LoginStatus } from './loginUi'
/** Cliente o equipo de BVA. */
export type LoginAudience = 'client' | 'bva'
/** Qué ve la persona: la contraseña, el segundo factor del equipo de BVA o los pasos de Google. */
export type LoginStep = 'credentials' | 'two-step' | 'google'

/** Tiempo para ver «Acceso concedido» en la tarjeta antes de entrar al panel. */
const GRANTED_MS = 700

const GOOGLE_OUTCOMES: readonly string[] = ['code', 'choose', 'error']

/**
 * Estado y envío del formulario de inicio de sesión. Correo y contraseña; si el correo tiene cuenta en
 * varios negocios se elige uno. El equipo de BVA pasa además por un segundo factor (la contraseña sola
 * nunca abre sesión), y «Continuar con Google» termina con un código que llega al correo.
 */
export function useLoginForm() {
  const navigate = useNavigate()
  const location = useLocation()
  const reduced = useReducedMotion()
  const values = signal({ email: '', password: '' })
  const status = signal<LoginStatus>('idle')
  const message = signal('')
  const choices = signal<LoginChoice[] | null>(null)
  // Por seguridad la pantalla no deja ver si es un acceso del equipo de BVA: solo se sabe al entrar.
  const audience = signal<LoginAudience>('client')
  const ui = { status, message }
  let timer: number | undefined
  inject(DestroyRef).onDestroy(() => IS_BROWSER && window.clearTimeout(timer))

  /** La sesión ya quedó abierta (la cookie la pone el servidor): se muestra «Acceso concedido» y se entra. */
  const enter = (isAdmin: boolean) => {
    choices.set(null)
    values.update((v) => ({ ...v, password: '' }))
    audience.set(isAdmin ? 'bva' : 'client')
    status.set('ok')
    message.set(text.form.ok)
    markSession(isAdmin ? 'admin' : 'panel')
    timer = window.setTimeout(() => void navigate(isAdmin ? PATHS.admin : PATHS.panel), reduced() ? 0 : GRANTED_MS)
  }

  const backToPassword = () => values.update((v) => ({ ...v, password: '' }))
  const second = useSecondFactor(ui, { onSignedIn: () => enter(true), onLeft: backToPassword })
  const google = useGoogleLogin(ui, { onSignedIn: () => enter(false), onLeft: backToPassword })

  const step = computed<LoginStep>(() => (second.stage() !== 'off' ? 'two-step' : google.stage() !== 'off' ? 'google' : 'credentials'))

  const setField = (name: 'email' | 'password', value: string) => {
    values.update((current) => ({ ...current, [name]: value }))
    choices.set(null)
    status.update((current) => (current === 'error' ? 'idle' : current))
  }

  const send = async (tenantSlug?: string | null) => {
    const current = values()
    if (!current.email.trim() || !current.password) {
      status.set('error')
      message.set(text.form.required)
      return
    }
    status.set('sending')
    message.set('')
    try {
      const reply = await login({ ...current, tenantSlug })
      if (reply.kind === 'choose') {
        choices.set(reply.tenants)
        status.set('idle')
        message.set(text.form.choose)
        return
      }
      if (reply.kind === 'mfa' || reply.kind === 'mfa_setup') {
        // La contraseña es correcta pero NO hay sesión: falta el segundo factor del equipo de BVA.
        choices.set(null)
        await second.begin(reply.kind === 'mfa' ? 'verify' : 'setup')
        return
      }
      enter(reply.kind === 'admin')
    } catch (error) {
      status.set('error')
      message.set(failureText(error, { invalid: text.form.invalid, tooMany: text.form.tooMany, network: text.form.network }))
    }
  }

  const submit = async (event: Event) => {
    event.preventDefault()
    await send()
  }

  /** Entra al negocio elegido de la lista (slug null = equipo de BVA). */
  const choose = (slug: string | null) => void send(slug)

  // Al volver de Google la dirección trae ?google=code|choose|error: se sigue el paso y se limpia la dirección.
  effect(() => {
    const outcome = new URLSearchParams(location.search()).get('google')
    if (!outcome || !GOOGLE_OUTCOMES.includes(outcome)) return
    untracked(() => {
      void google.resume(outcome as GoogleOutcome)
      void navigate(PATHS.login, { replace: true })
    })
  })

  return { values, audience, status, message, choices, step, second, google, setField, submit, choose }
}

export type LoginFormApi = ReturnType<typeof useLoginForm>
