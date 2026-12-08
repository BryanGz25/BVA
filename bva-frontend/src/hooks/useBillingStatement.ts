import { computed, signal } from '@angular/core'
import { useResource } from './useResource'
import { useSearchParams } from './useRouter'
import { fetchStatement } from '../services/billingService'
import { canContract, invoiceSections, type InvoiceMode } from '../utils/billingStatement'

/**
 * Facturación del panel: el estado de cuenta, cómo se agrupa la factura (junta o por concepto),
 * si se puede contratar algo nuevo y los atajos a Agentes y Módulos.
 */
export function useBillingStatement() {
  const statement = useResource(fetchStatement)
  const mode = signal<InvoiceMode>('junta')
  const search = useSearchParams()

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
    print: () => window.print(),
  }
}

export type BillingApi = ReturnType<typeof useBillingStatement>
