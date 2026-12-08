import { signal } from '@angular/core'
import { validateContact, type ContactErrors } from '../utils/validateContact'

export type SiteLeadValues = { name: string; email: string; phone: string; message: string; consent: boolean }

/**
 * Envía la solicitud a la empresa. Sin esta función (vista previa, galería, panel) el envío se
 * simula: nada sale del navegador. En el sitio real la manda a la API y devuelve el código.
 */
export type SendLead = (values: SiteLeadValues) => Promise<{ trackingCode: string | null }>

const EMPTY: SiteLeadValues = { name: '', email: '', phone: '', message: '', consent: false }

/**
 * Formulario «Le ayudamos» del sitio de un cliente: valores, validación (la misma que el contacto
 * de BVA, con consentimiento obligatorio por la Ley 8968), envío real o simulado y su resultado.
 */
export function useSiteLead(sender?: () => SendLead | undefined) {
  const values = signal<SiteLeadValues>(EMPTY)
  const errors = signal<ContactErrors>({})
  const status = signal<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const code = signal<string | null>(null)

  /** Cambia un campo y limpia su error. */
  const change = <K extends keyof SiteLeadValues>(name: K, value: SiteLeadValues[K]) => {
    values.update((v) => ({ ...v, [name]: value }))
    const field = (name === 'phone' ? 'whatsapp' : name) as keyof ContactErrors
    errors.update((e) => (e[field] ? { ...e, [field]: undefined } : e))
  }

  const submit = async (event?: Event) => {
    event?.preventDefault()
    const found = validateContact({ ...values(), whatsapp: values().phone })
    errors.set(found)
    if (Object.keys(found).length) return
    const send = sender?.()
    if (!send) {
      status.set('sent')
      return
    }
    status.set('sending')
    try {
      const reply = await send(values())
      code.set(reply.trackingCode)
      status.set('sent')
      values.set(EMPTY)
    } catch {
      status.set('error')
    }
  }

  return {
    values: values.asReadonly(),
    errors: errors.asReadonly(),
    status: status.asReadonly(),
    code: code.asReadonly(),
    change,
    submit,
  }
}
