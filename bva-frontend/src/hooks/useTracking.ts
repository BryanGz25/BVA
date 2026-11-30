import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useLocation } from 'react-router-dom'
import { trackRequest, type TrackedRequest } from '../services/trackingService'
import { tracking as text } from '../content/es'

type Status = 'idle' | 'searching' | 'found' | 'notFound' | 'error'

function readPrefill(state: unknown): { code: string; email: string } {
  const value = (state as { tracking?: { code?: unknown; email?: unknown } } | null)?.tracking
  return {
    code: typeof value?.code === 'string' ? value.code.slice(0, 40) : '',
    email: typeof value?.email === 'string' ? value.email.slice(0, 254) : '',
  }
}

/** Etapa del camino del servicio que corresponde a cada estado del CRM (null = cerrada). */
export function journeyStage(status: TrackedRequest['status']): number | null {
  if (status === 'new') return 1
  if (status === 'in_progress') return 2
  if (status === 'won') return 3
  return null
}

/**
 * Consulta de seguimiento: código y correo (pueden venir ya escritos al llegar desde el
 * formulario), estado de la búsqueda y resultado. Si llegan los dos datos, busca sola.
 */
export function useTracking() {
  const location = useLocation()
  const [values, setValues] = useState(() => readPrefill(location.state))
  const [status, setStatus] = useState<Status>('idle')
  const [message, setMessage] = useState('')
  const [result, setResult] = useState<TrackedRequest | null>(null)
  const autoRan = useRef(false)

  const search = useCallback(async (code: string, email: string) => {
    if (!code.trim() || !email.trim()) {
      setStatus('error')
      setMessage(text.required)
      return
    }
    setStatus('searching')
    setMessage('')
    try {
      const found = await trackRequest(code, email)
      setResult(found)
      setStatus(found ? 'found' : 'notFound')
      setMessage(found ? '' : text.notFound)
    } catch {
      setStatus('error')
      setMessage(text.error)
    }
  }, [])

  useEffect(() => {
    if (autoRan.current) return
    autoRan.current = true
    if (values.code && values.email) void search(values.code, values.email)
  }, [values, search])

  const handleChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }, [])

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      void search(values.code, values.email)
    },
    [values, search],
  )

  return { values, status, message, result, handleChange, handleSubmit }
}
