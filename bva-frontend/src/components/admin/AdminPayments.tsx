import AdminCard, { FilterChips, StatTiles } from './AdminCard'
import AdminPaymentTable from './AdminPaymentTable'
import { admin } from '../../content/es'
import { usePaymentFilter, type PaymentFilter } from '../../hooks/useAdminFilters'
import type { DemoTenant } from '../../config/adminDemo'
import { formatColones } from '../../utils/pricing'
import type { Payment } from '../../utils/adminBilling'

type Props = {
  payments: readonly Payment[]
  tenants: readonly DemoTenant[]
  today: string
  onMarkPaid: (id: number) => void
}

const { payments: text } = admin
const sum = (list: readonly Payment[]) => list.reduce((s, p) => s + p.amount, 0)

/** Pagos: lo cobrado este mes, lo pendiente y lo rechazado, y el historial con filtro por estado. */
export default function AdminPayments({ payments, tenants, today, onMarkPaid }: Props) {
  const { filter, setFilter, visible, count } = usePaymentFilter(payments)
  const month = today.slice(0, 7)
  const options = (Object.keys(text.filters) as PaymentFilter[]).map((id) => ({
    id,
    label: text.filters[id],
    count: count(id),
  }))
  return (
    <div className="grid gap-6">
      <StatTiles
        items={[
          {
            label: text.collected,
            value: formatColones(
              sum(payments.filter((p) => p.status === 'Pagado' && p.date.startsWith(month))),
            ),
          },
          {
            label: text.pending,
            value: formatColones(sum(payments.filter((p) => p.status === 'Pendiente'))),
          },
          { label: text.rejected, value: String(count('Rechazado')) },
          { label: admin.stats.pending, value: String(count('Pendiente')) },
        ]}
      />
      <AdminCard title={text.title} lead={text.lead}>
        <div className="mb-4">
          <FilterChips options={options} value={filter} onChange={setFilter} label={text.title} />
        </div>
        <AdminPaymentTable payments={visible} tenants={tenants} onMarkPaid={onMarkPaid} />
      </AdminCard>
    </div>
  )
}
