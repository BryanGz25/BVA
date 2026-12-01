import { useCallback, useState, type ChangeEvent, type FormEvent } from 'react'
import { useLocation } from 'react-router-dom'
import { validateContact, type ContactErrors } from '../utils/validateContact'
import { isPurchase, sendContactRequest, type Offering } from '../services/contactService'

export type ContactValues = {
  name: string
  email: string
  whatsapp: string
  business: string
  message: string
  consent: boolean
  /** Solo se pide si viene de armar una página (contratación). */
  termsAccepted: boolean
  /** Campo trampa para bots; las personas no lo ven. */
  website: string
}

export type ContactStatus = 'idle' | 'sending' | 'sent' | 'error'

const EMPTY: ContactValues = {
  name: '',
  email: '',
  whatsapp: '',
  business: '',
  message: '',
  consent: false,
  termsAccepted: false,
  website: '',
}

type Start = { values: ContactValues; offering: Offering | null }

/**
 * Valores iniciales: vacíos, o con el mensaje que deja la página blanca o el plan modular
 * (llega en el estado de la navegación, nunca en la URL).
 */
function initialState(state: unknown): Start {
  const prefill = (state as { prefill?: { message?: unknown; business?: unknown; offering?: unknown } } | null)?.prefill
  if (!prefill || typeof prefill.message !== 'string') return { values: EMPTY, offering: null }
  const offering = prefill.offering === 'white_page' || prefill.offering === 'modular' || prefill.offering === 'custom' ? prefill.offering : null
  return {
    offering,
    values: {
      ...EMPTY,
      message: prefill.message.slice(0, 2000),
      business: typeof prefill.business === 'string' ? prefill.business.slice(0, 80) : '',
    },
  }
}

/** Estado, validación y envío del formulario de contacto (o de contratación). */
export function useContactForm() {
  const location = useLocation()
  const [start] = useState(() => initialState(location.state))
  const { offering } = start
  const [values, setValues] = useState<ContactValues>(start.values)
  const [errors, setErrors] = useState<ContactErrors>({})
  const [status, setStatus] = useState<ContactStatus>('idle')
  const [result, setResult] = useState<{ trackingCode: string | null; email: string } | null>(null)

  const handleChange = useCallback((event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target
    const next = event.target instanceof HTMLInputElement && event.target.type === 'checkbox'
      ? event.target.checked
      : value
    setValues((current) => ({ ...current, [name]: next }))
    const field = name === 'termsAccepted' ? 'terms' : name
    setErrors((current) => (current[field as keyof ContactErrors] ? { ...current, [field]: undefined } : current))
  }, [])

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      if (values.website) {
        setResult({ trackingCode: null, email: '' })
        setStatus('sent')
        return
      }
      const found = validateContact(values, { requireTerms: isPurchase(offering) })
      setErrors(found)
      const firstField = Object.keys(found)[0]
      if (firstField) {
        const name = firstField === 'terms' ? 'termsAccepted' : firstField
        event.currentTarget.querySelector<HTMLElement>(`[name="${name}"]`)?.focus()
        return
      }
      setStatus('sending')
      try {
        const reply = await sendContactRequest({ ...values, offering })
        setResult({ trackingCode: reply.trackingCode, email: values.email.trim() })
        setStatus('sent')
        setValues(EMPTY)
      } catch {
        setStatus('error')
      }
    },
    [values, offering],
  )

  const restart = useCallback(() => {
    setResult(null)
    setStatus('idle')
  }, [])

  return { values, errors, status, offering, result, handleChange, handleSubmit, restart }
}
