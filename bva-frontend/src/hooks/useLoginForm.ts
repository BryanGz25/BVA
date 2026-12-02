import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { HttpError, login } from '../services/authService'
import { login as text } from '../content/es'
import { PATHS } from '../routing/paths'
import { markSession } from '../utils/sessionStore'
import { useReducedMotion } from '../context/MotionContext'

export type LoginStatus = 'idle' | 'sending' | 'ok' | 'error'
/** Cliente (entra con el identificador de su negocio) o equipo de BVA (sin negocio). */
export type LoginAudience = 'client' | 'bva'

const EMPTY = { tenant: '', email: '', password: '' }
/** Tiempo para ver «Acceso concedido» en la tarjeta antes de entrar al panel. */
const GRANTED_MS = 700

/** Estado y envío del formulario de inicio de sesión. El equipo de BVA entra directo a /admin. */
export function useLoginForm() {
  const navigate = useNavigate()
  const reduced = useReducedMotion()
  const [values, setValues] = useState(EMPTY)
  const [audience, setAudience] = useState<LoginAudience>('client')
  const [status, setStatus] = useState<LoginStatus>('idle')
  const [message, setMessage] = useState('')
  const timer = useRef<number>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const handleChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setStatus((current) => (current === 'error' ? 'idle' : current))
  }, [])

  const chooseAudience = useCallback((next: LoginAudience) => {
    setAudience(next)
    setStatus('idle')
    setMessage('')
  }, [])

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      const isAdmin = audience === 'bva'
      const problem =
        !isAdmin && !values.tenant.trim()
          ? text.form.tenantRequired
          : !values.email.trim() || !values.password
            ? text.form.required
            : null
      if (problem) {
        setStatus('error')
        setMessage(problem)
        return
      }
      setStatus('sending')
      setMessage('')
      try {
        await login({ ...values, tenant: isAdmin ? '' : values.tenant.trim() })
        setValues((current) => ({ ...current, password: '' }))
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
    [values, audience, navigate, reduced],
  )

  return { values, audience, status, message, handleChange, chooseAudience, handleSubmit }
}

export type LoginFormApi = ReturnType<typeof useLoginForm>
