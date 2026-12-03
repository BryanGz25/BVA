import AdminCard, { Badge, Table } from './AdminCard'
import PanelState from '../panel/PanelState'
import { SelectField } from './LiveUi'
import type { AgentSalesFilters } from '../../hooks/useAgentSalesFilters'
import type { AgentSales } from '../../services/adminAgentSalesService'
import { filterSales } from '../../utils/agentSales'
import { date, money } from '../../utils/agentStore'
import { adminAgentSales as text, agentStore } from '../../content/es'

const STATUSES = ['review', 'pending', 'paid', 'failed', 'expired', 'cancelled', 'refunded'] as const

/** Compras recientes; las que quedan «En revisión» muestran el motivo. */
export default function AgentSalesOrders({ data, f }: { data: AgentSales; f: AgentSalesFilters }) {
  const rows = filterSales(data.orders, { company: f.company, status: f.orderStatus })
  const product = (code: string) => data.products.find((p) => p.code === code)?.name ?? code
  return (
    <AdminCard title={text.orders} lead={text.ordersLead}>
      <div className="mb-4 max-w-xs">
        <SelectField label={text.orderStatus} value={f.orderStatus} onChange={f.setOrderStatus}>
          <option value="">{text.all}</option>
          {STATUSES.map((id) => <option key={id} value={id}>{agentStore.status[id]}</option>)}
        </SelectField>
      </div>
      <PanelState loading={false} error={false} empty={rows.length === 0} emptyText={agentStore.empty} onRetry={() => {}} />
      {rows.length > 0 && (
        <Table
          head={[...text.orderHead]}
          rows={rows.map((o) => [
            <span key="t" className="font-semibold">{o.tenantName}</span>,
            product(o.productCode),
            money(o.total),
            date(o.createdAt),
            <div key="s" className="grid gap-1">
              <span><Badge>{agentStore.status[o.status]}</Badge></span>
              {o.reviewReason && <span className="text-xs text-dim">{o.reviewReason}</span>}
            </div>,
          ])}
        />
      )}
    </AdminCard>
  )
}
