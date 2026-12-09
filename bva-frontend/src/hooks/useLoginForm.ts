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

const EMPTY = { email: '', password: '', code: '' }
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
  // Cuenta del equipo de BVA con segundo factor: se pide el código y se recuerda el negocio elegido.
  const [needCode, setNeedCode] = useState(false)
  const slug = useRef<string | null | undefined>(undefined)
  const timer = useRef<number>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  // Por seguridad la pantalla no deja ver si es un acceso del equipo de BVA: solo se sabe al entrar.
  const [audience, setAudience] = useState<LoginAudience>('client')

  const handleChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    if (name !== 'code') {
      setChoices(null)
      setNeedCode(false)
      slug.current = undefined
    }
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
      if (tenantSlug !== undefined) slug.current = tenantSlug
      try {
        const { code, ...credentials } = values
        const reply = await login({ ...credentials, tenantSlug: slug.current, ...(needCode && code.trim() ? { code: code.trim() } : {}) })
        if (reply.kind === 'choose') {
          setChoices(reply.tenants)
          setStatus('idle')
          setMessage(text.form.choose)
          return
        }
        const isAdmin = reply.kind === 'super_admin'
        setChoices(null)
        setNeedCode(false)
        setValues((current) => ({ ...current, password: '', code: '' }))
        setAudience(isAdmin ? 'bva' : 'client')
        setStatus('ok')
        setMessage(text.form.ok)
        markSession(isAdmin ? 'admin' : 'panel')
        timer.current = window.setTimeout(() => navigate(isAdmin ? PATHS.admin : PATHS.panel), reduced ? 0 : GRANTED_MS)
      } catch (error) {
        if (error instanceof HttpError && error.code === 'two_factor_required') {
          setChoices(null)
          setNeedCode(true)
          setStatus('idle')
          setMessage(text.form.codeNeeded)
          return
        }
        setStatus('error')
        if (error instanceof HttpError && error.code === 'two_factor_invalid') {
          setValues((current) => ({ ...current, code: '' }))
          setMessage(text.form.codeInvalid)
        } else if (error instanceof HttpError) {
          setMessage(error.status === 429 ? text.form.tooMany : text.form.invalid)
        } else {
          setMessage(text.form.network)
        }
      }
    },
    [values, needCode, navigate, reduced],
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

  return { values, audience, status, message, choices, needCode, handleChange, handleSubmit, choose }
}

export type LoginFormApi = ReturnType<typeof useLoginForm>
