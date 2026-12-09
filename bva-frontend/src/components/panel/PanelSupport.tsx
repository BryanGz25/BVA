import AdminCard, { Badge } from '../admin/AdminCard'
import PanelState from './PanelState'
import PanelTicket from './PanelTicket'
import SelectInput from '../ui/SelectInput'
import TextArea from '../ui/TextArea'
import TextInput from '../ui/TextInput'
import { BTN_LINE, BTN_MAIN, Feedback, Pager, SelectField, formatMoment } from '../admin/LiveUi'
import { useMyTickets } from '../../hooks/useSupportTickets'
import { TICKET_CATEGORIES, TICKET_STATUSES, type NewTicket } from '../../services/supportService'
import { panel } from '../../content/es'

const text = panel.support
const CATEGORY_OPTIONS = TICKET_CATEGORIES.map((value) => ({ value, label: text.categories[value] }))
const PRIORITY_OPTIONS = (['low', 'normal', 'high'] as const).map((value) => ({ value, label: text.priorities[value] }))

/** Soporte de BVA desde el panel de la empresa: abrir un ticket y seguir la conversación. */
export default function PanelSupport() {
  const s = useMyTickets()
  const items = s.list.data?.items ?? []
  return (
    <div className="grid gap-6">
      <AdminCard title={text.title} lead={text.lead}>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void s.submit()
          }}
          className="grid gap-4"
        >
          <h3 className="m-0 text-sm font-semibold">{text.newTitle}</h3>
          <TextInput id="ticket-subject" name="subject" label={text.subject} maxLength={160} value={s.form.subject} onChange={(e) => s.change('subject', e.target.value)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectInput id="ticket-category" label={text.category} value={s.form.category} options={CATEGORY_OPTIONS} onChange={(v) => s.change('category', v)} />
            <SelectInput id="ticket-priority" label={text.priority} value={s.form.priority} options={PRIORITY_OPTIONS} onChange={(v) => s.change('priority', v as NewTicket['priority'])} />
          </div>
          <TextArea id="ticket-body" name="body" label={text.body} rows={5} value={s.form.body} onChange={(e) => s.change('body', e.target.value)} />
          <p className="-mt-2 text-xs text-dim">{text.bodyHelp}</p>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={s.busy} className={`${BTN_MAIN} min-h-10`}>{s.busy ? text.sending : text.send}</button>
            <Feedback state={s.state} />
          </div>
        </form>
      </AdminCard>

      <AdminCard title={text.listTitle}>
        <div className="mb-4 flex">
          <SelectField label={text.filter} value={s.status} onChange={s.filter}>
            <option value="">{text.all}</option>
            {TICKET_STATUSES.map((status) => <option key={status} value={status}>{text.statuses[status]}</option>)}
          </SelectField>
        </div>
        <PanelState loading={s.list.loading && !s.list.data} error={s.list.error} empty={!s.list.loading && !s.list.error && items.length === 0} emptyText={text.empty} onRetry={s.list.reload} />
        {!s.list.error && items.length > 0 && (
          <ul className="m-0 grid list-none gap-3 p-0">
            {items.map((ticket) => {
              const open = s.open === ticket.id
              return (
                <li key={ticket.id} className="grid gap-2 rounded-lg border border-edge p-4 text-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="font-semibold wrap-break-word">{ticket.number} · {ticket.subject}</span>
                      <span className="text-xs text-dim">
                        {text.categories[ticket.category]} · {formatMoment(ticket.lastMessageAt)}{ticket.requesterName ? ` · ${text.by(ticket.requesterName)}` : ''}
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <Badge>{text.statuses[ticket.status]}</Badge>
                      <button type="button" aria-expanded={open} aria-label={`${open ? text.hide : text.show} ${ticket.number}`} onClick={() => s.setOpen(open ? null : ticket.id)} className={BTN_LINE}>
                        {open ? text.hide : text.show}
                      </button>
                    </span>
                  </div>
                  {open && <PanelTicket id={ticket.id} onChanged={s.list.reload} />}
                </li>
              )
            })}
          </ul>
        )}
        <Pager page={s.page} pages={s.pages} onPage={s.setPage} />
      </AdminCard>
    </div>
  )
}
