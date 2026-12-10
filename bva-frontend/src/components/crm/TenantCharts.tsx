import AdminCard from '../admin/AdminCard'
import LineChart from '../ui/LineChart'
import DonutChart from '../ui/DonutChart'
import { shortDay, tenantCharts } from '../../hooks/useTenantStats'
import type { TenantStats } from '../../services/crmService'
import { crm } from '../../content/es'
import { money } from '../../utils/crm'

const { stats: text } = crm

/** Gráficas del inicio del panel: visitas, ventas y citas por día, y solicitudes y prospectos por estado. */
export default function TenantCharts({ stats }: { stats: TenantStats }) {
  const { lines, shares } = tenantCharts(stats)
  if (lines.length === 0 && shares.length === 0) return null
  return (
    <AdminCard title={text.chartsTitle} lead={text.chartsLead}>
      <div className="grid gap-8">
        {lines.length > 0 && (
          <div className="grid gap-8 xl:grid-cols-2">
            {lines.map((chart) => (
              <LineChart
                key={chart.id}
                title={chart.title}
                labels={chart.labels}
                series={chart.series}
                xLabel={text.day}
                formatLabel={shortDay}
                formatValue={chart.money ? money : undefined}
                empty={chart.empty}
              />
            ))}
          </div>
        )}
        {shares.length > 0 && (
          <div className="grid gap-8 md:grid-cols-2">
            {shares.map((chart) => <DonutChart key={chart.id} title={chart.title} unit={chart.unit} items={chart.items} empty={chart.empty} />)}
          </div>
        )}
      </div>
    </AdminCard>
  )
}
