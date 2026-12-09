import { useCallback, useState } from 'react'
import { useAction, useResource } from './useResource'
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
const FILTER_KEYS = ['status', 'priority', 'assignedTo', 'q'] as const
/** Atajos de «Por atender» (?filtro=…): abren la bandeja ya filtrada. */
const PRESETS: Record<string, Partial<TicketFilters>> = {
  open: { status: 'open' },
  pending: { status: 'pending' },
  mine: { status: 'active', assignedTo: 'me' },
  unassigned: { status: 'active', assignedTo: 'none' },
}

/** Bandeja de tickets: filtros, búsqueda y páginas. Por defecto, los abiertos. */
export function useAdminTickets(initial?: string) {
  const [filters, setFilters] = useState<TicketFilters>({ status: 'active', priority: '', assignedTo: '', q: '', page: 1, ...(initial ? PRESETS[initial] : {}) })
  const [query, setQuery] = useState(filters.q)
  const fetcher = useCallback((signal: AbortSignal) => fetchAdminTickets(filters, signal), [filters])
  const list = useResource(fetcher)
  const setFilter = useCallback((key: (typeof FILTER_KEYS)[number], value: string) => setFilters((f) => ({ ...f, [key]: value, page: 1 })), [])
  const search = () => setFilter('q', query.trim())
  const setPage = (page: number) => setFilters((f) => ({ ...f, page }))
  const pages = Math.max(1, Math.ceil((list.data?.total ?? 0) / 20))
  return { list, filters, setFilter, query, setQuery, search, setPage, pages }
}

type ReplyKind = 'reply' | 'note'
type AfterReply = 'pending' | 'resolved' | 'open'

/** Un ticket: el hilo completo, cambiar estado, prioridad o responsable, y responder o anotar. */
export function useAdminTicket(id: string) {
  const fetcher = useCallback((signal: AbortSignal) => fetchAdminTicket(id, signal), [id])
  const detail = useResource(fetcher)
  const assignees = useResource(fetchAssignees)
  const action = useAction(adminLive.saveError)
  const [body, setBody] = useState('')
  const [kind, setKind] = useState<ReplyKind>('reply')
  const [after, setAfter] = useState<AfterReply>('pending')
  const [notice, setNotice] = useState('')

  const update = async (changes: TicketChanges) => {
    setNotice('')
    if (await action.run(() => updateAdminTicket(id, changes), text.saved)) detail.reload()
  }

  const send = async () => {
    if (!body.trim()) return
    setNotice('')
    const internal = kind === 'note'
    let emailed = false
    const ok = await action.run(async () => {
      emailed = (await replyAdminTicket(id, { body: body.trim(), internal, ...(internal ? {} : { status: after }) })).emailed
    })
    if (!ok) return
    setBody('')
    setNotice(internal ? text.noted : emailed ? text.sent : text.sentNoMail)
    detail.reload()
  }

  const state = notice && action.state.status === 'ok' ? { status: 'ok' as const, message: notice } : action.state
  return { detail, assignees, update, body, setBody, kind, setKind, after, setAfter, send, state, busy: action.busy }
}
