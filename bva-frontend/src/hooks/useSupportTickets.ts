import { computed, signal } from '@angular/core'
import { useAction, useResource, type ActionState } from './useResource'
import { fetchMyTicket, fetchMyTickets, openTicket, replyMyTicket, resolveMyTicket, type NewTicket } from '../services/supportService'
import { panel } from '../content/es'

const text = panel.support
const EMPTY: NewTicket = { subject: '', category: 'technical', priority: 'normal', body: '' }

/** Tickets de la empresa: lista con filtro y páginas, el abierto y el formulario de uno nuevo. */
export function useMyTickets() {
  const status = signal('')
  const page = signal(1)
  const open = signal<string | null>(null)
  const list = useResource((abort) => fetchMyTickets({ status: status(), page: page() }, abort))
  const action = useAction(text.error)
  const form = signal<NewTicket>(EMPTY)
  const sent = signal('')
  const change = <K extends keyof NewTicket>(key: K, value: NewTicket[K]) => form.update((f) => ({ ...f, [key]: value }))

  const filter = (value: string) => {
    status.set(value)
    page.set(1)
    open.set(null)
  }

  const submit = async () => {
    const f = form()
    if (f.subject.trim().length < 3 || !f.body.trim()) {
      action.fail(text.required)
      return
    }
    sent.set('')
    let number = ''
    const ok = await action.run(async () => {
      number = (await openTicket({ ...f, subject: f.subject.trim(), body: f.body.trim() })).number
    })
    if (!ok) return
    form.set(EMPTY)
    sent.set(number)
    if (status() || page() !== 1) filter('')
    else list.reload()
  }

  const pages = computed(() => Math.max(1, Math.ceil((list.data()?.total ?? 0) / 20)))
  const state = computed<ActionState>(() => (sent() && action.state().status === 'ok' ? { status: 'ok', message: text.sent(sent()) } : action.state()))
  return { list, status, filter, page, pages, open, form, change, submit, state, busy: action.busy }
}

/** La conversación de un ticket: responder o darlo por resuelto. */
export function useMyTicket(id: () => string, onChanged: () => void) {
  const detail = useResource((abort) => fetchMyTicket(id(), abort))
  const action = useAction(text.error)
  const reply = signal('')

  const after = (ok: boolean) => {
    if (!ok) return
    detail.reload()
    onChanged()
  }
  const send = async () => {
    const message = reply().trim()
    if (!message) return
    const ok = await action.run(() => replyMyTicket(id(), message), text.replied)
    if (ok) reply.set('')
    after(ok)
  }
  const resolve = async () => after(await action.run(() => resolveMyTicket(id()), text.resolved))
  return { detail, reply, send, resolve, state: action.state, busy: action.busy }
}
