import AdminCard, { StatTiles } from './AdminCard'
import PanelState from '../panel/PanelState'
import { SelectField } from './LiveUi'
import LiveAgentSalesProducts from './LiveAgentSalesProducts'
import LiveAgentSalesCourtesy from './LiveAgentSalesCourtesy'
import AgentSalesSubscriptions from './AgentSalesSubscriptions'
import AgentSalesOrders from './AgentSalesOrders'
import AgentSalesUsage from './AgentSalesUsage'
import { useAdminAgentSales } from '../../hooks/useAdminAgentSales'
import { useAgentSalesFilters } from '../../hooks/useAgentSalesFilters'
import { marginLabel, salesCompanies } from '../../utils/agentSales'
import { money } from '../../utils/agentStore'
import { adminAgentSales as text } from '../../content/es'

/** Venta de agentes: cifras y margen, precios, suscripciones, compras, consumo y cortesías. */
export default function LiveAgentSales({ initial }: { initial?: string }) {
  const a = useAdminAgentSales()
  const f = useAgentSalesFilters(initial)
  const d = a.data
  // Al guardar se vuelve a leer sin vaciar la pantalla, para no perder los filtros.
  if (!d || a.error)
    return (
      <AdminCard title={text.title}>
        <PanelState loading={a.loading} error={a.error} empty={false} emptyText="" onRetry={a.reload} />
      </AdminCard>
    )
  const s = d.summary
  const values = [
    String(s.activeSubscriptions),
    String(s.inGrace),
    String(s.paused),
    money(s.monthlyRecurring),
    money(s.revenueThisMonth),
    money(s.aiCostThisMonth),
    marginLabel(s.revenueThisMonth, s.aiCostThisMonth),
  ]
  const companies = salesCompanies([...d.subscriptions, ...d.orders, ...d.quotas])
  return (
    <div className="grid gap-6">
      <h2 className="font-display text-xl font-semibold">{text.title}</h2>
      <p role="status" className="empty:hidden">{a.message}</p>
      <StatTiles items={text.stats.map((label, i) => ({ label, value: values[i] }))} />
      <p className="text-xs text-dim">{text.marginNote}</p>
      <div className="max-w-xs">
        <SelectField label={text.filterCompany} value={f.company} onChange={f.setCompany}>
          <option value="">{text.allCompanies}</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </SelectField>
      </div>
      <AgentSalesSubscriptions data={d} a={a} f={f} />
      <AgentSalesOrders data={d} f={f} />
      <AgentSalesUsage data={d} company={f.company} />
      <LiveAgentSalesProducts a={a} />
      <LiveAgentSalesCourtesy a={a} />
    </div>
  )
}
