import { computed, linkedSignal, signal } from '@angular/core'
import { useAction, useResource, type ActionState } from './useResource'
import {
  fetchAdminTicket,
  fetchAdminTickets,
  fetchAssignees,
  replyAdminTicket,
  updateAdminTicket,
  type TicketChanges,
  type TicketFilters,
} from '../services/supportService'
import { adminLive } from '../content/es'

const text = adminLive.support
export type TicketFilterKey = 'status' | 'priority' | 'assignedTo' | 'q'
/** Atajos de «Por atender»: abren la bandeja ya filtrada. */
const PRESETS: Record<string, Partial<TicketFilters>> = {
  open: { status: 'open' },
  pending: { status: 'pending' },
  mine: { status: 'active', assignedTo: 'me' },
  unassigned: { status: 'active', assignedTo: 'none' },
}

/** Bandeja de tickets: filtros, búsqueda y páginas. Por defecto, los abiertos. */
export function useAdminTickets(initial: () => string | undefined) {

  const filters = linkedSignal<TicketFilters>(() => {
    const preset = initial()
    return { status: 'active', priority: '', assignedTo: '', q: '', page: 1, ...(preset ? PRESETS[preset] : {}) }
  })
  const query = linkedSignal(() => filters().q)
  const list = useResource((abort) => fetchAdminTickets(filters(), abort))
  const setFilter = (key: TicketFilterKey, value: string) => filters.update((f) => ({ ...f, [key]: value, page: 1 }))
  const search = () => setFilter('q', query().trim())
  const setPage = (page: number) => filters.update((f) => ({ ...f, page }))
  const pages = computed(() => Math.max(1, Math.ceil((list.data()?.total ?? 0) / 20)))
  return { list, filters, setFilter, query, search, setPage, pages }
}

export type ReplyKind = 'reply' | 'note'
export type AfterReply = 'pending' | 'resolved' | 'open'

/** Un ticket: el hilo completo, cambiar estado, prioridad o responsable, y responder o anotar. */
export function useAdminTicket(id: () => string) {
  const detail = useResource((abort) => fetchAdminTicket(id(), abort))
  const assignees = useResource(fetchAssignees)
  const action = useAction(adminLive.saveError)
  const body = signal('')
  const kind = signal<ReplyKind>('reply')
  const after = signal<AfterReply>('pending')
  const notice = signal('')

  const update = async (changes: TicketChanges) => {
    notice.set('')
    if (await action.run(() => updateAdminTicket(id(), changes), text.saved)) detail.reload()
  }

  const send = async () => {
    const message = body().trim()
    if (!message) return
    notice.set('')
    const internal = kind() === 'note'
    let emailed = false
    const ok = await action.run(async () => {
      emailed = (await replyAdminTicket(id(), { body: message, internal, ...(internal ? {} : { status: after() }) })).emailed
    })
    if (!ok) return
    body.set('')
    notice.set(internal ? text.noted : emailed ? text.sent : text.sentNoMail)
    detail.reload()
  }

  const state = computed<ActionState>(() => (notice() && action.state().status === 'ok' ? { status: 'ok', message: notice() } : action.state()))
  return { detail, assignees, update, body, kind, after, send, state, busy: action.busy }
}
