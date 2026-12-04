import AdminCard, { FilterChips } from '../admin/AdminCard'
import PanelState from './PanelState'
import WhatsappMessageRow from './WhatsappMessageRow'
import { Feedback, Pager } from '../admin/LiveUi'
import { useWhatsappInbox } from '../../hooks/useWhatsappInbox'
import type { InboxView } from '../../services/whatsappService'
import { panel } from '../../content/es'

const text = panel.whatsapp
const VIEWS: { id: InboxView; label: string }[] = [
  { id: 'attend', label: text.views.attend },
  { id: 'handled', label: text.views.handled },
  { id: 'all', label: text.views.all },
]

/** Bandeja de WhatsApp de la empresa. */
export default function WhatsappInbox() {
  const w = useWhatsappInbox()
  return (
    <AdminCard title={text.title} lead={text.lead}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <FilterChips options={VIEWS} value={w.view} onChange={w.setView} label={text.title} />
        {!w.loading && !w.error && w.toAttend > 0 && (
          <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-contrast">{text.toAttend(w.toAttend)}</span>
        )}
      </div>
      <div aria-live="polite" className="mb-3">
        <Feedback state={w.action.state} />
      </div>
      <PanelState loading={w.loading} error={w.error} empty={!w.items.length} emptyText={text.empty[w.view]} onRetry={w.reload} />
      {!w.loading && !w.error && w.items.length > 0 && (
        <ul className="m-0 grid list-none gap-3 p-0">
          {w.items.map((message) => (
            <WhatsappMessageRow key={message.id} message={message} busy={w.action.busy} onMark={(handled) => void w.mark(message.id, handled)} />
          ))}
        </ul>
      )}
      <Pager page={w.page} pages={w.pages} onPage={w.setPage} />
    </AdminCard>
  )
}
