import { signal } from '@angular/core'
import { crm } from '../content/es'
import { crmSend } from '../services/crmService'
import { HttpError } from '../services/httpClient'

/** Pasa una solicitud de la página de la empresa a clientes o prospectos. */
export function useRequestConvert(id: () => string | number) {
  const sending = signal(false)
  const state = signal<{ tone: 'ok' | 'error' | 'neutral'; message: string }>({ tone: 'neutral', message: '' })
  const convert = async (as: 'customer' | 'lead') => {
    sending.set(true)
    try {
      await crmSend('POST', `/crm/requests/${id()}/convert`, { as })
      state.set({ tone: 'ok', message: as === 'customer' ? crm.requests.doneCustomer : crm.requests.doneLead })
    } catch (error) {
      state.set({ tone: 'error', message: (error instanceof HttpError && error.detail) || crm.failed })
    } finally {
      sending.set(false)
    }
  }
  return { sending: sending.asReadonly(), state: state.asReadonly(), convert }
}
