import AdminCard, { Badge } from './AdminCard'
import PanelState from '../panel/PanelState'
import TicketReply from './TicketReply'
import TicketThread from './TicketThread'
import { BTN_LINE, Feedback, SelectField, formatMoment } from './LiveUi'
import { useAdminTicket } from '../../hooks/useAdminTickets'
import { TICKET_PRIORITIES, TICKET_STATUSES, type TicketPriority, type TicketStatus } from '../../services/supportService'
import { adminLive } from '../../content/es'

const text = adminLive.support

type Props = { id: string; onBack: () => void; onCompany: (tenantId: string) => void }

/** Un ticket: datos, estado, prioridad y responsable, la conversación completa y la respuesta. */
export default function LiveTicketDetail({ id, onBack, onCompany }: Props) {
  const d = useAdminTicket(id)
  const data = d.detail.data
  const back = <button type="button" onClick={onBack} className={BTN_LINE}>{text.back}</button>
  if (!data) {
    return (
      <AdminCard title={text.title} actions={back}>
        <PanelState loading={d.detail.loading} error={d.detail.error} empty={false} emptyText="" onRetry={d.detail.reload} />
      </AdminCard>
    )
  }
  const { ticket, messages } = data
  const people = d.assignees.data ?? []
  return (
    <AdminCard title={`${ticket.number} · ${ticket.subject}`} lead={text.categories[ticket.category]} actions={back}>
      <div className="grid gap-5">
        <div className="flex flex-wrap items-center gap-2">
          {ticket.overdue && <Badge>{text.overdue}</Badge>}
          <Badge>{text.statuses[ticket.status]}</Badge>
          {ticket.dueAt && <span className="text-xs text-dim">{text.due(formatMoment(ticket.dueAt))}</span>}
        </div>
        <dl className="m-0 grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-4">
          <div>
            <dt className="text-xs text-dim">{text.company}</dt>
            <dd className="m-0 font-semibold">
              {ticket.tenant ? (
                <button type="button" onClick={() => onCompany(ticket.tenant!.id)} className="cursor-pointer text-left text-blue-strong underline-offset-4 hover:underline dark:text-blue-soft">
                  {ticket.tenant.name}
                </button>
              ) : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-dim">{text.requester}</dt>
            <dd className="m-0 break-all">{ticket.requester ? `${ticket.requester.name} · ${ticket.requester.email}` : '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-dim">{text.created}</dt>
            <dd className="m-0">{formatMoment(ticket.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-xs text-dim">{text.firstResponse}</dt>
            <dd className="m-0">{ticket.firstResponseAt ? formatMoment(ticket.firstResponseAt) : text.waiting}</dd>
          </div>
        </dl>
        <div className="flex flex-wrap gap-3">
          <SelectField label={text.status} value={ticket.status} disabled={d.busy} onChange={(v) => void d.update({ status: v as TicketStatus })}>
            {TICKET_STATUSES.map((s) => <option key={s} value={s}>{text.statuses[s]}</option>)}
          </SelectField>
          <SelectField label={text.priority} value={ticket.priority} disabled={d.busy} onChange={(v) => void d.update({ priority: v as TicketPriority })}>
            {TICKET_PRIORITIES.map((p) => <option key={p} value={p}>{text.priorities[p]}</option>)}
          </SelectField>
          <SelectField label={text.assigned} value={ticket.assignee?.id ?? ''} disabled={d.busy} onChange={(v) => void d.update({ assignedTo: v || null })}>
            <option value="">{text.unassigned}</option>
            {ticket.assignee && !people.some((p) => p.id === ticket.assignee!.id) && <option value={ticket.assignee.id}>{ticket.assignee.name}</option>}
            {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </SelectField>
        </div>
        <section aria-label={text.thread} className="grid gap-2">
          <h3 className="m-0 text-sm font-semibold">{text.thread}</h3>
          <TicketThread
            messages={messages.map((m) => ({ ...m, tag: m.internal ? text.internalTag : undefined, side: m.author === 'admin' ? ('end' as const) : ('start' as const), who: m.authorName ?? (m.author === 'admin' ? text.bva : '—') }))}
          />
        </section>
        {ticket.status === 'closed' ? <p className="m-0 text-sm text-dim">{text.closedNote}</p> : <TicketReply reply={d} />}
        <Feedback state={d.state} />
      </div>
    </AdminCard>
  )
}
