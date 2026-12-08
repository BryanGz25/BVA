import { DestroyRef, inject, signal } from '@angular/core'
import { HttpError, login, type LoginChoice } from '../services/authService'
import { login as text } from '../content/es'
import { PATHS } from '../routing/paths'
import { markSession } from '../utils/sessionStore'
import { useReducedMotion } from '../context/motion'
import { useNavigate } from './useRouter'
import { IS_BROWSER } from '../utils/browser'

export type LoginStatus = 'idle' | 'sending' | 'ok' | 'error'
/** Cliente o equipo de BVA. */
export type LoginAudience = 'client' | 'bva'

/** Tiempo para ver «Acceso concedido» en la tarjeta antes de entrar al panel. */
const GRANTED_MS = 700

/**
 * Estado y envío del formulario de inicio de sesión: solo correo y contraseña. Si el correo tiene
 * cuenta en varios negocios, el servidor (tras validar la contraseña) devuelve cuáles y se elige uno.
 */
export function useLoginForm() {
  const navigate = useNavigate()
  const reduced = useReducedMotion()
  const values = signal({ email: '', password: '' })
  const status = signal<LoginStatus>('idle')
  const message = signal('')
  const choices = signal<LoginChoice[] | null>(null)
  // Por seguridad la pantalla no deja ver si es un acceso del equipo de BVA: solo se sabe al entrar.
  const audience = signal<LoginAudience>('client')
  let timer: number | undefined
  inject(DestroyRef).onDestroy(() => IS_BROWSER && window.clearTimeout(timer))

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
      const isAdmin = reply.kind === 'super_admin'
      choices.set(null)
      values.update((v) => ({ ...v, password: '' }))
      audience.set(isAdmin ? 'bva' : 'client')
      status.set('ok')
      message.set(text.form.ok)
      markSession(isAdmin ? 'admin' : 'panel')
      timer = window.setTimeout(() => void navigate(isAdmin ? PATHS.admin : PATHS.panel), reduced() ? 0 : GRANTED_MS)
    } catch (error) {
      status.set('error')
      if (error instanceof HttpError) {
        message.set(error.status === 429 ? text.form.tooMany : text.form.invalid)
      } else {
        message.set(text.form.network)
      }
    }
  }

  const submit = async (event: Event) => {
    event.preventDefault()
    await send()
  }

  /** Entra al negocio elegido de la lista (slug null = equipo de BVA). */
  const choose = (slug: string | null) => void send(slug)

  return { values, audience, status, message, choices, setField, submit, choose }
}

export type LoginFormApi = ReturnType<typeof useLoginForm>
