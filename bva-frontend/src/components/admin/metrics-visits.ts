import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { StatTiles } from './admin-card'
import { LineChart } from '../ui/line-chart'
import { RankList } from './rank-list'
import { count, shortDay, trendPercent } from '../../utils/adminMetrics'
import type { AdminMetrics } from '../../services/adminInsightsService'
import { adminLive } from '../../content/es'

const { visits: text } = adminLive.metrics

/** Visitas: cifras clave, línea de visitas por día y las páginas más vistas de BVA y de los clientes. */
@Component({
  selector: 'bva-metrics-visits',
  imports: [StatTiles, LineChart, RankList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-4' },
  template: `
    <bva-stat-tiles [items]="tiles()" />
    <div class="grid gap-6 rounded-xl border border-edge bg-surface p-5 shadow-sm transition-colors duration-300 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
      <bva-line-chart [title]="text.chartTitle" [labels]="days()" [series]="series()" [xLabel]="text.tableDay" [formatLabel]="shortDay" [empty]="text.none" />
      <bva-rank-list [title]="text.topPages" [empty]="text.none" [items]="pages()" />
      <bva-rank-list [title]="text.topSites" [empty]="text.none" [items]="sites()" />
    </div>
    <p class="text-xs text-dim">{{ text.privacy }}</p>
  `,
})
export class MetricsVisits {
  readonly visits = input.required<AdminMetrics['visits']>()
  protected readonly text = text
  protected readonly shortDay = shortDay
  protected readonly days = computed(() => this.visits().byDay.map((d) => d.day))
  protected readonly series = computed(() => [{ id: 'visits', name: text.tableViews, values: this.visits().byDay.map((d) => d.views) }])
  protected readonly pages = computed(() => this.visits().topPages.map((p) => ({ label: p.path, value: p.views })))
  protected readonly sites = computed(() => this.visits().topSites.map((s) => ({ label: s.name, value: s.views })))
  protected readonly tiles = computed(() => {
    const v = this.visits()
    const trend = trendPercent(v.last30, v.previous30)
    return [
      { label: text.today, value: count(v.today) },
      { label: text.last7, value: count(v.last7) },
      { label: text.last30, value: count(v.last30), hint: trend === null ? text.trendNew : text.trend(trend) },
      { label: text.clientSites, value: count(v.clientSites30) },
    ]
  })
}
