import { useCallback, useState, type ChangeEvent, type FormEvent } from 'react'
import { HttpError, login } from '../services/authService'
import { login as text } from '../content/es'

export type LoginStatus = 'idle' | 'sending' | 'ok' | 'error'

const EMPTY = { tenant: '', email: '', password: '' }

/** Estado y envío del formulario de inicio de sesión. */
export function useLoginForm() {
  const [values, setValues] = useState(EMPTY)
  const [status, setStatus] = useState<LoginStatus>('idle')
  const [message, setMessage] = useState('')

  const handleChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }, [])

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      if (!values.email.trim() || !values.password) {
        setStatus('error')
        setMessage(text.form.required)
        return
      }
      setStatus('sending')
      try {
        await login(values)
        setValues(EMPTY)
        setStatus('ok')
        setMessage(text.form.ok)
      } catch (error) {
        setStatus('error')
        if (error instanceof HttpError) {
          setMessage(error.status === 429 ? text.form.tooMany : text.form.invalid)
        } else {
          setMessage(text.form.network)
        }
      }
    },
    [values],
  )

  return { values, status, message, handleChange, handleSubmit }
}
