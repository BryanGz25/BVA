import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { StatTiles } from './admin-card'
import { PanelState } from '../panel/panel-state'
import { useAdminRevenue } from '../../hooks/useAdminBilling'
import { recurringTotals } from '../../utils/adminOverview'
import { money } from '../../utils/crm'
import { adminLive } from '../../content/es'

const text = adminLive.overview

/** Ingreso recurrente (planes + agentes de IA) y lo cobrado del mes. El detalle vive en «Ingresos». */
@Component({
  selector: 'bva-overview-money',
  imports: [StatTiles, PanelState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (r.data(); as data) {
      <bva-stat-tiles [items]="tiles()" />
    } @else {
      <bva-panel-state [loading]="r.loading()" [error]="r.error()" [empty]="false" emptyText="" (retry)="r.reload()" />
    }
  `,
})
export class OverviewMoney {
  readonly agentsMonthly = input.required<number>()
  protected readonly r = useAdminRevenue()
  protected readonly tiles = computed(() => {
    const t = recurringTotals(this.r.data()?.currencies ?? [], this.agentsMonthly())
    return [
      { label: text.totalMrr, value: money(t.total) },
      { label: text.plansMrr, value: money(t.plans) },
      { label: text.agentsMrr, value: money(t.agents) },
      { label: text.collected('CRC'), value: money(t.collected) },
    ]
  })
}
