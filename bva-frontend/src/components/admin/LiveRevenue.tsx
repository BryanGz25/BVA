import AdminCard, { StatTiles, Table } from './AdminCard'
import PanelState from '../panel/PanelState'
import { useAdminRevenue } from '../../hooks/useAdminBilling'
import { formatAmount, monthLabel } from '../../utils/billingForm'
import { adminLive } from '../../content/es'

const { billing: text } = adminLive

/** Ingresos reales por moneda: recurrente, cobrado por mes y pendiente. */
export default function LiveRevenue() {
  const { data, loading, error, reload } = useAdminRevenue()
  if (!data) {
    return <PanelState loading={loading} error={error} empty={false} emptyText="" onRetry={reload} />
  }
  return (
    <div className="grid gap-6">
      {data.currencies.map((c) => (
        <div key={c.currency} className="grid gap-4">
          <StatTiles
            items={[
              { label: text.mrr, value: formatAmount(c.monthlyRecurring, c.currency) },
              { label: text.collected, value: formatAmount(c.collectedThisMonth, c.currency) },
              { label: text.pendingTotal, value: formatAmount(c.pending, c.currency) },
              { label: text.activeCount, value: String(c.activeSubscriptions) },
            ]}
          />
          <AdminCard title={text.revenueTitle(c.currency)} lead={text.revenueLead}>
            <Table head={[...text.revenueHead]} rows={c.byMonth.map((m) => [monthLabel(m.month), formatAmount(m.total, c.currency)])} />
          </AdminCard>
        </div>
      ))}
    </div>
  )
}
