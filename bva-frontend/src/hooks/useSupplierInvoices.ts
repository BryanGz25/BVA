import { effect, signal } from '@angular/core'
import { HttpError } from '../services/httpClient'
import { fetchSupplierInvoices, reviewSupplierInvoice, type SupplierInvoiceView } from '../services/agentWorkService'
import { reportUnauthorized } from '../utils/sessionStore'
import { agentSections } from '../content/es'

/** Facturas de proveedores que registró el agente de facturas, para aprobarlas o rechazarlas. */
export function useSupplierInvoices(version: () => number) {
  const invoices = signal<SupplierInvoiceView[]>([])
  const loading = signal(true)
  const error = signal('')
  const busy = signal<string | null>(null)

  effect((onCleanup) => {
    version()
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    loading.set(true)
    fetchSupplierInvoices(controller.signal)
      .then((list) => invoices.set(list))
      .catch((e: unknown) => reportUnauthorized(e))
      .finally(() => !controller.signal.aborted && loading.set(false))
  })

  const review = async (id: string, status: 'approved' | 'rejected') => {
    busy.set(id)
    error.set('')
    try {
      const updated = await reviewSupplierInvoice(id, status)
      invoices.update((list) => list.map((invoice) => (invoice.id === id ? updated : invoice)))
    } catch (e) {
      reportUnauthorized(e)
      error.set((e instanceof HttpError && e.detail) || agentSections.invoices.failed)
    } finally {
      busy.set(null)
    }
  }

  return { invoices: invoices.asReadonly(), loading: loading.asReadonly(), error: error.asReadonly(), busy: busy.asReadonly(), review }
}
