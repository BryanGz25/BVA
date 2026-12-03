import AdminCard, { Table } from './AdminCard'
import PanelState from '../panel/PanelState'
import type { AgentSales } from '../../services/adminAgentSalesService'
import { filterSales, quotaUsage } from '../../utils/agentSales'
import { date } from '../../utils/agentStore'
import { adminAgentSales as text, agentStore } from '../../content/es'

const COLOR = { ok: 'text-dim', high: 'font-semibold text-amber-700 dark:text-amber-300', full: 'font-semibold text-error dark:text-red-300' }

/** Consumo del cupo por empresa y agente, el más gastado primero. */
export default function AgentSalesUsage({ data, company }: { data: AgentSales; company: string }) {
  const rows = filterSales(data.quotas, { company, status: '' })
    .map((q) => ({ ...q, usage: quotaUsage(q.usedRuns, q.includedRuns, q.extraRuns) }))
    .sort((a, b) => b.usage.percent - a.usage.percent)
  return (
    <AdminCard title={text.usage} lead={text.usageLead}>
      <PanelState loading={false} error={false} empty={rows.length === 0} emptyText={agentStore.empty} onRetry={() => {}} />
      {rows.length > 0 && (
        <Table
          head={[...text.usageHead]}
          rows={rows.map((q) => [
            <span key="t" className="font-semibold">{q.tenantName}</span>,
            q.agentName,
            agentStore.used(q.usedRuns, q.includedRuns, q.extraRuns),
            <span key="p" className={COLOR[q.usage.level]}>{`${q.usage.percent} %`}</span>,
            date(q.periodEnd),
          ])}
        />
      )}
    </AdminCard>
  )
}
