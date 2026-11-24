import { useCallback, useState, type ChangeEvent, type FormEvent } from 'react'
import { useLocation } from 'react-router-dom'
import { validateContact, type ContactErrors } from '../utils/validateContact'
import { sendContactRequest } from '../services/contactService'

export type ContactValues = {
  name: string
  email: string
  whatsapp: string
  business: string
  message: string
  consent: boolean
  /** Campo trampa para bots; las personas no lo ven. */
  website: string
}

/** idle | sending | sent | simulated | error */
export type ContactStatus = 'idle' | 'sending' | 'sent' | 'simulated' | 'error'

const EMPTY: ContactValues = {
  name: '',
  email: '',
  whatsapp: '',
  business: '',
  message: '',
  consent: false,
  website: '',
}

/**
 * Valores iniciales: vacíos, o con el mensaje que deja la vista previa de la página blanca
 * (llega en el estado de la navegación, nunca en la URL).
 */
function initialValues(state: unknown): ContactValues {
  const prefill = (state as { prefill?: { message?: unknown; business?: unknown } } | null)?.prefill
  if (!prefill || typeof prefill.message !== 'string') return EMPTY
  return {
    ...EMPTY,
    message: prefill.message.slice(0, 2000),
    business: typeof prefill.business === 'string' ? prefill.business.slice(0, 80) : '',
  }
}

/** Estado, validación y envío del formulario de contacto. */
export function useContactForm() {
  const location = useLocation()
  const [values, setValues] = useState<ContactValues>(() => initialValues(location.state))
  const [errors, setErrors] = useState<ContactErrors>({})
  const [status, setStatus] = useState<ContactStatus>('idle')

  const handleChange = useCallback((event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target
    const next = event.target instanceof HTMLInputElement && event.target.type === 'checkbox'
      ? event.target.checked
      : value
    setValues((current) => ({ ...current, [name]: next }))
    setErrors((current) => (current[name as keyof ContactErrors] ? { ...current, [name]: undefined } : current))
  }, [])

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      if (values.website) {
        setStatus('sent')
        return
      }
      const found = validateContact(values)
      setErrors(found)
      const firstField = Object.keys(found)[0]
      if (firstField) {
        event.currentTarget.querySelector<HTMLElement>(`[name="${firstField}"]`)?.focus()
        return
      }
      setStatus('sending')
      try {
        const result = await sendContactRequest(values)
        setStatus(result.simulated ? 'simulated' : 'sent')
        setValues(EMPTY)
      } catch {
        setStatus('error')
      }
    },
    [values],
  )

  return { values, errors, status, handleChange, handleSubmit }
}
