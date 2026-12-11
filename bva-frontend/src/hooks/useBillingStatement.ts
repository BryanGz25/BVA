import { computed, effect, signal, untracked } from '@angular/core'
import { useResource } from './useResource'
import { useSearchParams } from './useRouter'
import { confirmPlanPaypal, fetchStatement, startPlanPaypal } from '../services/billingService'
import { HttpError } from '../services/httpClient'
import { billing as text } from '../content/es'
import { canContract, invoiceSections, type InvoiceMode } from '../utils/billingStatement'

/**
 * Facturación del panel: el estado de cuenta, cómo se agrupa la factura (junta o por concepto),
 * si se puede contratar algo nuevo y los atajos a Agentes y Módulos.
 */
export function useBillingStatement() {
  const statement = useResource(fetchStatement)
  const mode = signal<InvoiceMode>('junta')
  const search = useSearchParams()

  const paypalBusy = signal(false)
  const paypalMessage = signal('')

  /** Manda a PayPal a pagar el siguiente periodo del plan. */
  const payWithPaypal = async () => {
    if (paypalBusy()) return
    paypalBusy.set(true)
    paypalMessage.set('')
    try {
      window.location.assign((await startPlanPaypal()).checkoutUrl)
    } catch (e) {
      paypalMessage.set(e instanceof HttpError && e.detail ? e.detail : text.actions.paypalFailed)
      paypalBusy.set(false)
    }
  }

  // Volvió de PayPal (?token=<orden>): el servidor revisa la orden y, si está pagada, renueva el plan.
  let checked = ''
  effect(() => {
    const token = search.params().get('token')
    if (!token || checked === token || search.params().get('tab') !== 'plan') return
    checked = token
    untracked(() => {
      paypalBusy.set(true)
      paypalMessage.set(text.actions.paypalChecking)
      confirmPlanPaypal(token)
        .then((status) => paypalMessage.set(text.actions.paypalResult[status] ?? ''))
        .catch((e: unknown) => paypalMessage.set(e instanceof HttpError && e.detail ? e.detail : text.actions.paypalFailed))
        .finally(() => {
          paypalBusy.set(false)
          statement.reload()
          const next = new URLSearchParams(search.params())
          next.delete('token')
          next.delete('PayerID')
          search.set(next, { replace: true })
        })
    })
  })

  const goTo = (tab: 'agentes' | 'modulos' | 'plan') => {
    const next = new URLSearchParams(search.params())
    next.set('tab', tab)
    search.set(next)
  }

  return {
    ...statement,
    mode,
    setMode: (m: InvoiceMode) => mode.set(m),
    sections: computed(() => {
      const data = statement.data()
      return data ? invoiceSections(data, mode()) : []
    }),
    contract: computed(() => {
      const data = statement.data()
      return data ? canContract(data.standing) : false
    }),
    goTo,
    payWithPaypal,
    paypalBusy: paypalBusy.asReadonly(),
    paypalMessage: paypalMessage.asReadonly(),
    print: () => window.print(),
  }
}

export type BillingApi = ReturnType<typeof useBillingStatement>
