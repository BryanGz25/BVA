import AdminCard, { Badge, FilterChips, StatTiles, Table } from './AdminCard'
import { admin, pricing } from '../../content/es'
import { useSubscriptionFilter, type SubscriptionFilter } from '../../hooks/useAdminFilters'
import type { DemoTenant } from '../../config/adminDemo'
import { formatColones } from '../../utils/pricing'
import { formatDate, monthlyRecurring, planLabel, tenantQuote } from '../../utils/adminBilling'

type Props = { tenants: readonly DemoTenant[]; today: string; onOpen: (id: number) => void }

const { subscriptions: text } = admin

/** Suscripciones: ingreso recurrente, estado de cada empresa y próximo cobro, con filtro por estado. */
export default function AdminSubscriptions({ tenants, today, onOpen }: Props) {
  const { filter, setFilter, visible, count } = useSubscriptionFilter(tenants, today)
  const mrr = monthlyRecurring(tenants)
  const options = (Object.keys(text.filters) as SubscriptionFilter[]).map((id) => ({
    id,
    label: text.filters[id],
    count: count(id),
  }))
  return (
    <div className="grid gap-6">
      <StatTiles
        items={[
          { label: text.mrr, value: formatColones(mrr) },
          { label: text.arr, value: formatColones(mrr * 12) },
          {
            label: text.active,
            value: String(count('Al día') + count('Por vencer') + count('Vencida')),
          },
          { label: text.attention, value: String(count('Por vencer') + count('Vencida')) },
        ]}
      />
      <AdminCard title={text.title} lead={text.lead}>
        <div className="mb-4">
          <FilterChips options={options} value={filter} onChange={setFilter} label={text.title} />
        </div>
        <Table
          head={[...text.head]}
          rows={visible.map(({ tenant: t, state }) => [
            <button
              key="n"
              type="button"
              onClick={() => onOpen(t.id)}
              className="cursor-pointer text-left font-semibold underline-offset-4 hover:underline"
            >
              {t.name}
            </button>,
            planLabel(t),
            pricing.billing[t.billing],
            <span key="m" className="font-semibold whitespace-nowrap">
              {formatColones(tenantQuote(t).perMonth)}
            </span>,
            <span key="d" className="whitespace-nowrap">
              {formatDate(t.nextCharge)}
            </span>,
            <Badge key="s">{state}</Badge>,
          ])}
        />
      </AdminCard>
    </div>
  )
}
