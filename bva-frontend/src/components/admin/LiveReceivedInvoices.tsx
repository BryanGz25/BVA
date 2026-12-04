import AdminCard, { FilterChips } from './AdminCard'
import PanelState from '../panel/PanelState'
import ReceivedInvoiceRow from './ReceivedInvoiceRow'
import { Feedback, Pager } from './LiveUi'
import { useReceivedInvoices } from '../../hooks/useReceivedInvoices'
import type { InvoiceStatus } from '../../services/receivedInvoicesService'
import { adminLive } from '../../content/es'

const text = adminLive.invoices
const FILTERS: { id: InvoiceStatus | ''; label: string }[] = [
  { id: 'pending', label: text.filters.pending },
  { id: 'reviewed', label: text.filters.reviewed },
  { id: 'discarded', label: text.filters.discarded },
  { id: '', label: text.filters.all },
]

/** Facturas del buzón de BVA (n8n): se revisan, se descartan o vuelven a pendientes. */
export default function LiveReceivedInvoices({ initial }: { initial?: string }) {
  const a = useReceivedInvoices(initial)
  return (
    <AdminCard title={text.title} lead={text.lead}>
      <div className="mb-4">
        <FilterChips options={FILTERS} value={a.status} onChange={a.setStatus} label={text.title} />
      </div>
      <div aria-live="polite" className="mb-3">
        <Feedback state={a.action.state} />
      </div>
      <PanelState loading={a.loading} error={a.error} empty={!a.items.length} emptyText={text.empty} onRetry={a.reload} />
      {!a.loading && !a.error && a.items.length > 0 && (
        <ul className="m-0 grid list-none gap-3 p-0">
          {a.items.map((invoice) => (
            <ReceivedInvoiceRow
              key={invoice.id}
              invoice={invoice}
              busy={a.action.busy}
              open={a.open?.id === invoice.id ? a.open : null}
              opening={a.opening === invoice.id}
              onToggleText={() => void a.toggleText(invoice.id)}
              onReview={(status) => void a.review(invoice.id, status)}
            />
          ))}
        </ul>
      )}
      <Pager page={a.page} pages={a.pages} onPage={a.setPage} />
    </AdminCard>
  )
}
