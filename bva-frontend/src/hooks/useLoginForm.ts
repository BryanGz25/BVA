import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { HttpError, login, type LoginChoice } from '../services/authService'
import { login as text } from '../content/es'
import { PATHS } from '../routing/paths'
import { markSession } from '../utils/sessionStore'
import { useReducedMotion } from '../context/MotionContext'

export type LoginStatus = 'idle' | 'sending' | 'ok' | 'error'
/** Cliente o equipo de BVA. */
export type LoginAudience = 'client' | 'bva'

const EMPTY = { email: '', password: '' }
/** Tiempo para ver «Acceso concedido» en la tarjeta antes de entrar al panel. */
const GRANTED_MS = 700

/**
 * Estado y envío del formulario de inicio de sesión: solo correo y contraseña. Si el correo tiene
 * cuenta en varios negocios, el servidor (tras validar la contraseña) devuelve cuáles y se elige uno.
 */
export function useLoginForm() {
  const navigate = useNavigate()
  const reduced = useReducedMotion()
  const [values, setValues] = useState(EMPTY)
  const [status, setStatus] = useState<LoginStatus>('idle')
  const [message, setMessage] = useState('')
  const [choices, setChoices] = useState<LoginChoice[] | null>(null)
  const timer = useRef<number>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  // Por seguridad la pantalla no deja ver si es un acceso del equipo de BVA: solo se sabe al entrar.
  const [audience, setAudience] = useState<LoginAudience>('client')

  const handleChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setChoices(null)
    setStatus((current) => (current === 'error' ? 'idle' : current))
  }, [])

  const send = useCallback(
    async (tenantSlug?: string | null) => {
      if (!values.email.trim() || !values.password) {
        setStatus('error')
        setMessage(text.form.required)
        return
      }
      setStatus('sending')
      setMessage('')
      try {
        const reply = await login({ ...values, tenantSlug })
        if (reply.kind === 'choose') {
          setChoices(reply.tenants)
          setStatus('idle')
          setMessage(text.form.choose)
          return
        }
        const isAdmin = reply.kind === 'super_admin'
        setChoices(null)
        setValues((current) => ({ ...current, password: '' }))
        setAudience(isAdmin ? 'bva' : 'client')
        setStatus('ok')
        setMessage(text.form.ok)
        markSession(isAdmin ? 'admin' : 'panel')
        timer.current = window.setTimeout(() => navigate(isAdmin ? PATHS.admin : PATHS.panel), reduced ? 0 : GRANTED_MS)
      } catch (error) {
        setStatus('error')
        if (error instanceof HttpError) {
          setMessage(error.status === 429 ? text.form.tooMany : text.form.invalid)
        } else {
          setMessage(text.form.network)
        }
      }
    },
    [values, navigate, reduced],
  )

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      await send()
    },
    [send],
  )

  /** Entra al negocio elegido de la lista (slug null = equipo de BVA). */
  const choose = useCallback((slug: string | null) => void send(slug), [send])

  return { values, audience, status, message, choices, handleChange, handleSubmit, choose }
}

export type LoginFormApi = ReturnType<typeof useLoginForm>
