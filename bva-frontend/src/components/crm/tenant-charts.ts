import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { LineChart } from '../ui/line-chart'
import { DonutChart } from '../ui/donut-chart'
import { plainNumber } from '../ui/share-bar'
import { shortDay, tenantCharts } from '../../utils/tenantCharts'
import type { TenantStats } from '../../services/crmService'
import { money } from '../../utils/crm'
import { crm } from '../../content/es'

/** Gráficas del inicio del panel: visitas, ventas y citas por día, y solicitudes y prospectos por estado. */
@Component({
  selector: 'bva-tenant-charts',
  imports: [AdminCard, LineChart, DonutChart],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (charts().lines.length > 0 || charts().shares.length > 0) {
      <bva-admin-card [title]="text.chartsTitle" [lead]="text.chartsLead">
        <div class="grid gap-8">
          @if (charts().lines.length > 0) {
            <div class="grid gap-8 xl:grid-cols-2">
              @for (chart of charts().lines; track chart.id) {
                <bva-line-chart [title]="chart.title" [labels]="chart.labels" [series]="chart.series" [xLabel]="text.day" [formatLabel]="shortDay"
                  [formatValue]="chart.money ? money : plain" [empty]="chart.empty" />
              }
            </div>
          }
          @if (charts().shares.length > 0) {
            <div class="grid gap-8 md:grid-cols-2">
              @for (chart of charts().shares; track chart.id) {
                <bva-donut-chart [title]="chart.title" [unit]="chart.unit" [items]="chart.items" [empty]="chart.empty" />
              }
            </div>
          }
        </div>
      </bva-admin-card>
    }
  `,
})
export class TenantCharts {
  readonly stats = input.required<TenantStats>()
  protected readonly text = crm.stats
  protected readonly shortDay = shortDay
  protected readonly money = (value: number) => money(value)
  protected readonly plain = plainNumber
  protected readonly charts = computed(() => tenantCharts(this.stats()))
}
