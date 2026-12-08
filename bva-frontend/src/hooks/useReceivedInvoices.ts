import { computed, linkedSignal, signal } from '@angular/core'
import { useAction, useResource } from './useResource'
import { fetchReceivedInvoice, fetchReceivedInvoices, reviewReceivedInvoice, type InvoiceStatus } from '../services/receivedInvoicesService'
import type { Id } from '../services/adminTenantService'
import { adminLive } from '../content/es'

const text = adminLive.invoices

/**
 * Facturas del buzón de BVA que llegan por n8n. Abre en «Pendientes»; desde «Por atender» puede
 * llegar con otro filtro. El texto de un PDF se pide solo al abrirlo.
 */
export function useReceivedInvoices(initial: () => string | undefined) {
  const status = linkedSignal<InvoiceStatus | ''>(() => (['pending', 'reviewed', 'discarded', ''] as const).find((s) => s === initial()) ?? 'pending')
  const page = signal(1)
  const open = signal<{ id: Id; text: string | null } | null>(null)
  const opening = signal<Id | null>(null)
  const resource = useResource((abort) => fetchReceivedInvoices(status(), page(), abort))
  const action = useAction(adminLive.saveError)

  /** Abre el texto del PDF (o lo cierra si ya estaba abierto). */
  const toggleText = async (id: Id) => {
    if (open()?.id === id) return open.set(null)
    opening.set(id)
    try {
      const invoice = await fetchReceivedInvoice(id)
      open.set({ id, text: invoice.text ?? null })
    } catch {
      open.set({ id, text: null })
    } finally {
      opening.set(null)
    }
  }

  const review = async (id: Id, next: InvoiceStatus) => {
    if (action.busy()) return
    const ok = await action.run(() => reviewReceivedInvoice(id, next), text.done[next])
    if (ok) {
      if (open()?.id === id) open.set(null)
      resource.reload()
    }
  }

  return {
    ...resource,
    items: computed(() => resource.data()?.items ?? []),
    pages: computed(() => resource.data()?.pages ?? 1),
    action,
    status,
    page,
    setPage: (p: number) => page.set(p),
    open,
    opening,
    toggleText,
    review,
    setStatus: (value: InvoiceStatus | '') => {
      status.set(value)
      page.set(1)
      open.set(null)
    },
  }
}
