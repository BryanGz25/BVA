import { StatTiles } from './AdminCard'
import LineChart from '../ui/LineChart'
import RankList from './RankList'
import { count, shortDay, trendPercent } from '../../utils/adminMetrics'
import type { AdminMetrics } from '../../services/adminInsightsService'
import { adminLive } from '../../content/es'

const { visits: text } = adminLive.metrics

/** Visitas: cifras clave, línea de visitas por día y las páginas más vistas de BVA y de los clientes. */
export default function MetricsVisits({ visits }: { visits: AdminMetrics['visits'] }) {
  const trend = trendPercent(visits.last30, visits.previous30)
  const tiles = [
    { label: text.today, value: count(visits.today) },
    { label: text.last7, value: count(visits.last7) },
    { label: text.last30, value: count(visits.last30), hint: trend === null ? text.trendNew : text.trend(trend) },
    { label: text.clientSites, value: count(visits.clientSites30) },
  ]
  return (
    <div className="grid gap-4">
      <StatTiles items={tiles} />
      <div className="grid gap-6 rounded-xl border border-edge bg-surface p-5 shadow-sm transition-colors duration-300 lg:grid-cols-[2fr_1fr_1fr]">
        <LineChart
          title={text.chartTitle}
          labels={visits.byDay.map((d) => d.day)}
          series={[{ id: 'visits', name: text.tableViews, values: visits.byDay.map((d) => d.views) }]}
          xLabel={text.tableDay}
          formatLabel={shortDay}
          empty={text.none}
        />
        <RankList title={text.topPages} empty={text.none} items={visits.topPages.map((p) => ({ label: p.path, value: p.views }))} />
        <RankList title={text.topSites} empty={text.none} items={visits.topSites.map((s) => ({ label: s.name, value: s.views }))} />
      </div>
      <p className="text-xs text-dim">{text.privacy}</p>
    </div>
  )
}
