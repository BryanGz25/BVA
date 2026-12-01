import { useState } from 'react'
import { crm } from '../content/es'
import { crmSend } from '../services/crmService'
import { HttpError } from '../services/httpClient'

/** Pasa una solicitud de la página de la empresa a clientes o prospectos. */
export function useRequestConvert(id: string | number) {
  const [sending, setSending] = useState(false)
  const [state, setState] = useState<{ tone: 'ok' | 'error' | 'neutral'; message: string }>({ tone: 'neutral', message: '' })
  const convert = async (as: 'customer' | 'lead') => {
    setSending(true)
    try {
      await crmSend('POST', `/crm/requests/${id}/convert`, { as })
      setState({ tone: 'ok', message: as === 'customer' ? crm.requests.doneCustomer : crm.requests.doneLead })
    } catch (error) {
      setState({ tone: 'error', message: (error instanceof HttpError && error.detail) || crm.failed })
    } finally {
      setSending(false)
    }
  }
  return { sending, state, convert }
}
