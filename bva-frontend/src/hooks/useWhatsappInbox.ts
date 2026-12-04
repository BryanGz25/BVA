import { useCallback, useState } from 'react'
import { useAction, useResource } from './useResource'
import { fetchInbox, setHandled, type InboxView } from '../services/whatsappService'
import { panel } from '../content/es'

const text = panel.whatsapp

/** Bandeja de WhatsApp: abre en «Por atender» (lo que el bot no respondió y nadie marcó). */
export function useWhatsappInbox() {
  const [view, setViewState] = useState<InboxView>('attend')
  const [page, setPage] = useState(1)
  const fetcher = useCallback((signal: AbortSignal) => fetchInbox(view, page, signal), [view, page])
  const resource = useResource(fetcher)
  const action = useAction(text.failed)

  const mark = async (id: string, handled: boolean) => {
    if (action.busy) return
    const ok = await action.run(() => setHandled(id, handled), handled ? text.handledDone : text.reopenedDone)
    if (ok) resource.reload()
  }

  return {
    ...resource,
    items: resource.data?.items ?? [],
    pages: resource.data?.pages ?? 1,
    toAttend: resource.data?.toAttend ?? 0,
    action,
    view,
    page,
    setPage,
    mark,
    setView: (value: InboxView) => {
      setViewState(value)
      setPage(1)
    },
  }
}
