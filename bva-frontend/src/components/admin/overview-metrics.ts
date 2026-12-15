import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { OverviewGroup } from './overview-group'
import { MetricsVisits } from './metrics-visits'
import { MetricsAi, MetricsSubscriptions } from './metrics-business'
import { AiReliability } from './ai-reliability'
import { PanelState } from '../panel/panel-state'
import { useAdminMetrics } from '../../hooks/useAdminOps'
import { adminLive } from '../../content/es'

/** Visitas, suscripciones e IA. Carga aparte: si falla, el resto del resumen sigue visible. */
@Component({
  selector: 'bva-overview-metrics',
  imports: [OverviewGroup, MetricsVisits, MetricsAi, MetricsSubscriptions, AiReliability, PanelState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (complete(); as data) {
      <bva-overview-group [title]="text.visits"><bva-metrics-visits [visits]="data.visits" /></bva-overview-group>
      <bva-overview-group [title]="text.business"><bva-metrics-subscriptions [subscriptions]="data.subscriptions" /></bva-overview-group>
      <bva-overview-group [title]="text.ai"><bva-metrics-ai [ai]="data.ai" [people]="data.people" /><bva-ai-reliability [ai]="data.ai" /></bva-overview-group>
    } @else {
      <!-- Un servidor viejo o una respuesta incompleta no rompe el resumen: se ofrece reintentar. -->
      <bva-panel-state [loading]="m.loading()" [error]="m.error() || (!m.loading() && !complete())" (retry)="m.reload()" />
    }
  `,
})
export class OverviewMetrics {
  protected readonly text = adminLive.metrics.groups
  protected readonly m = useAdminMetrics()
  protected readonly complete = computed(() => {
    const data = this.m.data()
    return data?.visits?.byDay && data.subscriptions?.byStatus && data.ai?.byResult && data.people ? data : null
  })
}
