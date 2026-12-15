import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { INPUT } from '../admin/live-ui'
import { PanelState } from './panel-state'
import { PanelAgentValueCard } from './panel-agent-value-card'
import { useAgentValue } from '../../hooks/useAgentValue'
import { hoursLabel, localMoment, monthName, thisMonth } from '../../utils/agentValue'
import { agentValue } from '../../content/es'

/** Valor del mes de cada agente de la empresa (solo owner y admin), con selector de mes. */
@Component({
  selector: 'bva-panel-agent-value',
  imports: [AdminCard, PanelState, PanelAgentValueCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="title()" [lead]="text.lead">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <label class="grid gap-1 text-sm font-semibold">
          {{ text.month }}
          <input type="month" [class]="input" [value]="v.data()?.month ?? ''" [max]="max" (change)="pick($event)" />
        </label>
        @if (period(); as p) {
          <p class="m-0 text-sm text-dim">{{ p }}</p>
        }
      </div>
      <bva-panel-state [loading]="v.loading()" [error]="v.error() ? text.failed : false" [empty]="empty()" [emptyText]="text.empty" (retry)="v.reload()" />
      @if (!v.loading() && v.data(); as d) {
        @if (d.agents.length) {
          <ul class="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
            @for (agent of d.agents; track agent.code) {
              <li><bva-panel-agent-value-card [agent]="agent" /></li>
            }
          </ul>
          <p class="mt-4 mb-0 text-xs text-dim">{{ text.note(d.assumptions.attributionDays) }}</p>
        }
      }
    </bva-admin-card>
  `,
})
export class PanelAgentValue {
  protected readonly text = agentValue
  protected readonly input = INPUT
  protected readonly max = thisMonth()
  protected readonly v = useAgentValue()
  protected readonly empty = computed(() => !this.v.loading() && !this.v.error() && (this.v.data()?.agents.length ?? 0) === 0)
  protected readonly title = computed(() => {
    const d = this.v.data()
    const hours = d ? hoursLabel(d.totals.minutesSaved) : null
    return d ? `${this.text.title} · ${monthName(d.month)}${hours ? ` · ${this.text.hours(hours)} (${this.text.estimated})` : ''}` : this.text.title
  })
  protected readonly period = computed(() => {
    const d = this.v.data()
    if (!d) return null
    return d.partial ? this.text.partial(localMoment(d.compare.until, d.timezone)) : this.text.closed
  })
  protected pick(event: Event) {
    this.v.setMonth((event.target as HTMLInputElement).value)
  }
}
