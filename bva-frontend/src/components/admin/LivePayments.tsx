import ExportButton from './ExportButton'
import AdminCard, { Badge, Table } from './AdminCard'
import PanelState from '../panel/PanelState'
import { BTN_LINE, BTN_MAIN, Feedback, Pager, SelectField, formatDay } from './LiveUi'
import { useAdminPayments } from '../../hooks/useAdminBilling'
import { formatAmount } from '../../utils/billingForm'
import { adminLive } from '../../content/es'

const { billing: text } = adminLive

/** Pagos reales: historial y confirmación o rechazo de los pendientes. */
export default function LivePayments({ initial, tenantId, onChanged }: { initial?: string; tenantId?: string; onChanged?: () => void }) {
  const p = useAdminPayments(initial, tenantId, onChanged)
  const items = p.data?.items ?? []
  return (
    <AdminCard title={text.paymentsTitle} lead={text.paymentsLead} actions={<ExportButton kind="pagos" />}>
      <div className="mb-4 max-w-xs">
        <SelectField label={text.status} value={p.status} onChange={p.filter}>
          <option value="">{text.all}</option>
          {Object.entries(text.paymentStatuses).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </SelectField>
      </div>
      <PanelState loading={p.loading && !p.data} error={p.error} empty={!p.loading && !p.error && items.length === 0} emptyText={text.noPayments} onRetry={p.reload} />
      <Feedback state={p.state} />
      {!p.error && items.length > 0 && (
        <Table paginate={false}
          head={[...text.paymentHead]}
          rows={items.map((row) => [
            <span key="t" className="font-semibold">{row.tenant}</span>,
            formatDay(`${row.paidOn}T12:00:00`),
            formatAmount(row.amount, row.currency),
            `${text.methods[row.method]}${row.reference ? ` · ${row.reference}` : ''}`,
            <Badge key="s">{text.paymentStatuses[row.status]}</Badge>,
            row.status === 'pending' ? (
              <div key="a" className="flex flex-wrap gap-2">
                <button type="button" disabled={p.busy} onClick={() => void p.resolve(row, 'paid', true)} aria-label={`${text.confirmRenew}: ${row.tenant}`} className={BTN_MAIN}>{text.confirmRenew}</button>
                <button type="button" disabled={p.busy} onClick={() => void p.resolve(row, 'rejected')} aria-label={`${text.reject}: ${row.tenant}`} className={BTN_LINE}>{text.reject}</button>
              </div>
            ) : null,
          ])}
        />
      )}
      <Pager page={p.page} pages={p.pages} onPage={p.setPage} />
    </AdminCard>
  )
}
