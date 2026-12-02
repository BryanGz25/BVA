import { useCallback, useState, type ChangeEvent, type FormEvent } from 'react'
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
export function useSiteLead(send?: SendLead) {
  const [values, setValues] = useState<SiteLeadValues>(EMPTY)
  const [errors, setErrors] = useState<ContactErrors>({})
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [code, setCode] = useState<string | null>(null)

  const change = useCallback((event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target
    const next = event.target instanceof HTMLInputElement && event.target.type === 'checkbox' ? event.target.checked : value
    setValues((v) => ({ ...v, [name]: next }))
    const field = name === 'phone' ? 'whatsapp' : name
    setErrors((e) => (e[field as keyof ContactErrors] ? { ...e, [field]: undefined } : e))
  }, [])

  const submit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      const found = validateContact({ ...values, whatsapp: values.phone })
      setErrors(found)
      if (Object.keys(found).length) return
      if (!send) {
        setStatus('sent')
        return
      }
      setStatus('sending')
      try {
        const reply = await send(values)
        setCode(reply.trackingCode)
        setStatus('sent')
        setValues(EMPTY)
      } catch {
        setStatus('error')
      }
    },
    [values, send],
  )

  return { values, errors, status, code, change, submit }
}
