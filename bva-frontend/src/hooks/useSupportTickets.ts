import { useCallback, useState } from 'react'
import { useAction, useResource } from './useResource'
import { fetchMyTicket, fetchMyTickets, openTicket, replyMyTicket, resolveMyTicket, type NewTicket } from '../services/supportService'
import { panel } from '../content/es'

const text = panel.support
const EMPTY: NewTicket = { subject: '', category: 'technical', priority: 'normal', body: '' }

/** Tickets de la empresa: lista con filtro y páginas, el abierto y el formulario de uno nuevo. */
export function useMyTickets() {
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<string | null>(null)
  const fetcher = useCallback((signal: AbortSignal) => fetchMyTickets({ status, page }, signal), [status, page])
  const list = useResource(fetcher)
  const action = useAction(text.error)
  const [form, setForm] = useState<NewTicket>(EMPTY)
  const [sent, setSent] = useState('')
  const change = useCallback(<K extends keyof NewTicket>(key: K, value: NewTicket[K]) => setForm((f) => ({ ...f, [key]: value })), [])

  const filter = useCallback((value: string) => {
    setStatus(value)
    setPage(1)
    setOpen(null)
  }, [])

  const submit = async () => {
    if (form.subject.trim().length < 3 || !form.body.trim()) {
      action.fail(text.required)
      return
    }
    setSent('')
    let number = ''
    const ok = await action.run(async () => {
      number = (await openTicket({ ...form, subject: form.subject.trim(), body: form.body.trim() })).number
    })
    if (!ok) return
    setForm(EMPTY)
    setSent(number)
    if (status || page !== 1) filter('')
    else list.reload()
  }

  const pages = Math.max(1, Math.ceil((list.data?.total ?? 0) / 20))
  const state = sent && action.state.status === 'ok' ? { status: 'ok' as const, message: text.sent(sent) } : action.state
  return { list, status, filter, page, setPage, pages, open, setOpen, form, change, submit, state, busy: action.busy }
}

/** La conversación de un ticket: responder o darlo por resuelto. */
export function useMyTicket(id: string, onChanged: () => void) {
  const fetcher = useCallback((signal: AbortSignal) => fetchMyTicket(id, signal), [id])
  const detail = useResource(fetcher)
  const action = useAction(text.error)
  const [reply, setReply] = useState('')

  const after = (ok: boolean) => {
    if (!ok) return
    detail.reload()
    onChanged()
  }
  const send = async () => {
    if (!reply.trim()) return
    const ok = await action.run(() => replyMyTicket(id, reply.trim()), text.replied)
    if (ok) setReply('')
    after(ok)
  }
  const resolve = async () => after(await action.run(() => resolveMyTicket(id), text.resolved))
  return { detail, reply, setReply, send, resolve, state: action.state, busy: action.busy }
}
