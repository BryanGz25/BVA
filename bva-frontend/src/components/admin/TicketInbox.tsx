import AdminCard, { Badge, StatTiles } from './AdminCard'
import PanelState from '../panel/PanelState'
import { BTN_LINE, INPUT, Pager, SelectField, formatMoment } from './LiveUi'
import { useAdminTickets } from '../../hooks/useAdminTickets'
import { TICKET_PRIORITIES, TICKET_STATUSES } from '../../services/supportService'
import { count } from '../../utils/adminMetrics'
import { adminLive } from '../../content/es'

const text = adminLive.support

/** Bandeja de tickets de las empresas: cifras, filtros, búsqueda y la lista. */
export default function TicketInbox({ initial, onOpen }: { initial?: string; onOpen: (id: string) => void }) {
  const t = useAdminTickets(initial)
  const data = t.list.data
  const items = data?.items ?? []
  const c = data?.counts
  return (
    <div className="grid gap-6">
      {c && (
        <StatTiles
          items={[
            { label: text.counts.open, value: count(c.open) },
            { label: text.counts.overdue, value: count(c.overdue) },
            { label: text.counts.pending, value: count(c.pending) },
            { label: text.counts.unassigned, value: count(c.unassigned), hint: `${text.counts.mine}: ${count(c.mine)}` },
          ]}
        />
      )}
      <AdminCard title={text.title} lead={text.lead(data?.firstResponseHours ?? 24)}>
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <SelectField label={text.status} value={t.filters.status} onChange={(v) => t.setFilter('status', v)}>
            <option value="active">{text.active}</option>
            {TICKET_STATUSES.map((s) => <option key={s} value={s}>{text.statuses[s]}</option>)}
            <option value="">{text.all}</option>
          </SelectField>
          <SelectField label={text.priority} value={t.filters.priority} onChange={(v) => t.setFilter('priority', v)}>
            <option value="">{text.all}</option>
            {TICKET_PRIORITIES.map((p) => <option key={p} value={p}>{text.priorities[p]}</option>)}
          </SelectField>
          <SelectField label={text.assigned} value={t.filters.assignedTo} onChange={(v) => t.setFilter('assignedTo', v)}>
            <option value="">{text.anyone}</option>
            <option value="me">{text.me}</option>
            <option value="none">{text.none}</option>
          </SelectField>
          <form noValidate onSubmit={(e) => { e.preventDefault(); t.search() }} className="flex items-end gap-2">
            <label className="flex flex-col gap-1 text-xs font-semibold">
              {text.search}
              <input type="search" value={t.query} maxLength={80} onChange={(e) => t.setQuery(e.target.value)} className={INPUT} />
            </label>
          </form>
        </div>
        <PanelState loading={t.list.loading && !data} error={t.list.error} empty={!t.list.loading && !t.list.error && items.length === 0} emptyText={text.empty} onRetry={t.list.reload} />
        {!t.list.error && items.length > 0 && (
          <ul className="m-0 grid list-none gap-3 p-0">
            {items.map((item) => (
              <li key={item.id} className={`grid gap-2 rounded-lg border p-4 text-sm transition-colors ${item.overdue ? 'border-error/50' : 'border-edge'}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-semibold wrap-break-word">{item.number} · {item.subject}</span>
                    <span className="text-xs text-dim">
                      {item.tenant?.name ?? '—'} · {item.requester?.name ?? '—'} · {text.categories[item.category]} · {formatMoment(item.lastMessageAt)}
                    </span>
                    <span className="text-xs text-dim">{text.assigned}: {item.assignee?.name ?? text.unassigned}{item.dueAt ? ` · ${text.due(formatMoment(item.dueAt))}` : ''}</span>
                  </span>
                  <span className="flex flex-wrap items-center gap-2">
                    {item.overdue && <Badge>{text.overdue}</Badge>}
                    {item.priority !== 'normal' && <Badge>{text.priorities[item.priority]}</Badge>}
                    <Badge>{text.statuses[item.status]}</Badge>
                    <button type="button" aria-label={text.openTicket(item.number)} onClick={() => onOpen(item.id)} className={BTN_LINE}>
                      {text.view}
                    </button>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
        <Pager page={t.filters.page} pages={t.pages} onPage={t.setPage} />
      </AdminCard>
    </div>
  )
}
