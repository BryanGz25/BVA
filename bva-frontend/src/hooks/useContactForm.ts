import { signal } from '@angular/core'
import { validateContact, type ContactErrors } from '../utils/validateContact'
import { isPurchase, sendContactRequest, type Offering } from '../services/contactService'
import { useLocation } from './useRouter'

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
  const offering = (['white_page', 'modular', 'custom', 'agents'] as const).find((o) => o === prefill.offering) ?? null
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
  const start = initialState(location.state())
  const { offering } = start
  const values = signal<ContactValues>(start.values)
  const errors = signal<ContactErrors>({})
  const status = signal<ContactStatus>('idle')
  const result = signal<{ trackingCode: string | null; email: string } | null>(null)

  /** Cambia un campo y limpia su error. */
  const change = <K extends keyof ContactValues>(name: K, value: ContactValues[K]) => {
    values.update((current) => ({ ...current, [name]: value }))
    const field = (name === 'termsAccepted' ? 'terms' : name) as keyof ContactErrors
    errors.update((current) => (current[field] ? { ...current, [field]: undefined } : current))
  }

  const submit = async (event: Event) => {
    event.preventDefault()
    const form = event.currentTarget as HTMLFormElement
    if (values().website) {
      result.set({ trackingCode: null, email: '' })
      status.set('sent')
      return
    }
    const found = validateContact(values(), { requireTerms: isPurchase(offering) })
    errors.set(found)
    const firstField = Object.keys(found)[0]
    if (firstField) {
      const name = firstField === 'terms' ? 'termsAccepted' : firstField
      form.querySelector<HTMLElement>(`[name="${name}"]`)?.focus()
      return
    }
    status.set('sending')
    try {
      const reply = await sendContactRequest({ ...values(), offering })
      result.set({ trackingCode: reply.trackingCode, email: values().email.trim() })
      status.set('sent')
      values.set(EMPTY)
    } catch {
      status.set('error')
    }
  }

  const restart = () => {
    result.set(null)
    status.set('idle')
  }

  return {
    values: values.asReadonly(),
    errors: errors.asReadonly(),
    status: status.asReadonly(),
    offering,
    result: result.asReadonly(),
    change,
    submit,
    restart,
  }
}
