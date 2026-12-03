import { StatTiles } from './AdminCard'
import PanelState from '../panel/PanelState'
import { useAdminRevenue } from '../../hooks/useAdminBilling'
import { recurringTotals } from '../../utils/adminOverview'
import { money } from '../../utils/crm'
import { adminLive } from '../../content/es'

const { overview: text } = adminLive

/** Ingreso recurrente (planes + agentes de IA) y lo cobrado del mes. El detalle vive en «Ingresos». */
export default function OverviewMoney({ agentsMonthly }: { agentsMonthly: number }) {
  const { data, loading, error, reload } = useAdminRevenue()
  if (!data) {
    return <PanelState loading={loading} error={error} empty={false} emptyText="" onRetry={reload} />
  }
  const t = recurringTotals(data.currencies, agentsMonthly)
  return (
    <StatTiles
      items={[
        { label: text.totalMrr, value: money(t.total) },
        { label: text.plansMrr, value: money(t.plans) },
        { label: text.agentsMrr, value: money(t.agents) },
        { label: text.collected('CRC'), value: money(t.collected) },
      ]}
    />
  )
}
