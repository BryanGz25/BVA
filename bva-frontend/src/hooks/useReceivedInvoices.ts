import { useCallback, useState } from 'react'
import { useAction, useResource } from './useResource'
import {
  fetchReceivedInvoice,
  fetchReceivedInvoices,
  reviewReceivedInvoice,
  type InvoiceStatus,
} from '../services/receivedInvoicesService'
import type { Id } from '../services/adminTenantService'
import { adminLive } from '../content/es'

const text = adminLive.invoices

/**
 * Facturas del buzón de BVA que llegan por n8n. Abre en «Pendientes»; desde «Por atender» puede
 * llegar con otro filtro. El texto de un PDF se pide solo al abrirlo.
 */
export function useReceivedInvoices(initial?: string) {
  const start = (['pending', 'reviewed', 'discarded', ''] as const).find((s) => s === initial) ?? 'pending'
  const [status, setStatusState] = useState<InvoiceStatus | ''>(start)
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<{ id: Id; text: string | null } | null>(null)
  const [opening, setOpening] = useState<Id | null>(null)
  const fetcher = useCallback(
    (signal: AbortSignal) => fetchReceivedInvoices(status, page, signal),
    [status, page],
  )
  const resource = useResource(fetcher)
  const action = useAction(adminLive.saveError)

  /** Abre el texto del PDF (o lo cierra si ya estaba abierto). */
  const toggleText = async (id: Id) => {
    if (open?.id === id) return setOpen(null)
    setOpening(id)
    try {
      const invoice = await fetchReceivedInvoice(id)
      setOpen({ id, text: invoice.text ?? null })
    } catch {
      setOpen({ id, text: null })
    } finally {
      setOpening(null)
    }
  }

  const review = async (id: Id, next: InvoiceStatus) => {
    if (action.busy) return
    const ok = await action.run(() => reviewReceivedInvoice(id, next), text.done[next])
    if (ok) {
      if (open?.id === id) setOpen(null)
      resource.reload()
    }
  }

  return {
    ...resource,
    items: resource.data?.items ?? [],
    pages: resource.data?.pages ?? 1,
    action,
    status,
    page,
    setPage,
    open,
    opening,
    toggleText,
    review,
    setStatus: (value: InvoiceStatus | '') => {
      setStatusState(value)
      setPage(1)
      setOpen(null)
    },
  }
}
