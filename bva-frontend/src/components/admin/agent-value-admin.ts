import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { AdminCard, AdminTable } from './admin-card'
import { INPUT } from './live-ui'
import { PanelState } from '../panel/panel-state'
import { AgentValueIdle } from './agent-value-idle'
import { useAdminAgentValue } from '../../hooks/useAgentValue'
import { hoursLabel, isLoss, phrases, thisMonth } from '../../utils/agentValue'
import { money } from '../../utils/agentStore'
import { adminAgentValue } from '../../content/es'

/**
 * /admin › Venta de agentes › Valor: por empresa y agente, lo que generó en el mes, la fiabilidad,
 * el costo de IA y el margen; y las licencias activas sin uso. Sin BVA ni pruebas salvo que se pidan.
 */
@Component({
  selector: 'bva-agent-value-admin',
  imports: [AdminCard, AdminTable, PanelState, AgentValueIdle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-6' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <div class="mb-4 flex flex-wrap items-end gap-4">
        <label class="grid gap-1 text-sm font-semibold">
          {{ text.month }}
          <input type="month" [class]="input" [value]="v.data()?.month ?? ''" [max]="max" (change)="pick($event)" />
        </label>
        <label class="flex items-center gap-2 text-sm">
          <input type="checkbox" [checked]="v.platform()" (change)="v.platform.set(checked($event))" /> {{ text.includePlatform }}
        </label>
        <label class="flex items-center gap-2 text-sm">
          <input type="checkbox" [checked]="v.test()" (change)="v.test.set(checked($event))" /> {{ text.includeTest }}
        </label>
      </div>
      <bva-panel-state [loading]="v.loading()" [error]="v.error() ? text.failed : false" [empty]="!v.loading() && !v.error() && rows().length === 0" [emptyText]="text.empty" (retry)="v.reload()" />
      @if (!v.loading() && rows().length > 0) {
        <bva-admin-table [head]="head" [rows]="rows()">
          <ng-template let-r>
            <td>
              <span class="font-semibold">{{ r.tenantName }}</span>
              @if (r.isTest) { <span class="ml-1 text-xs text-dim">({{ text.test }})</span> }
              @if (r.isPlatform) { <span class="ml-1 text-xs text-dim">({{ text.platform }})</span> }
            </td>
            <td>{{ r.name }}</td>
            <td>{{ r.summary }}</td>
            <td>{{ r.hours }}</td>
            <td>{{ text.reliability(r.runs.ok, r.runs.total) }}</td>
            <td>{{ money(r.aiCost) }}</td>
            <td>{{ r.revenue ? money(r.revenue) : r.noRevenue }}</td>
            <td [class]="r.negative ? 'font-semibold text-error' : ''">{{ r.margin ? money(r.margin) : '—' }}</td>
          </ng-template>
        </bva-admin-table>
        <p class="mt-3 mb-0 text-xs text-dim">{{ text.marginNote }}</p>
      }
    </bva-admin-card>
    @if (!v.loading() && v.data(); as d) {
      <bva-agent-value-idle [rows]="idle()" [days]="d.idleDays" />
    }
  `,
})
export class AgentValueAdmin {
  protected readonly text = adminAgentValue
  protected readonly input = INPUT
  protected readonly max = thisMonth()
  protected readonly money = money
  protected readonly head = [...adminAgentValue.head]
  protected readonly v = useAdminAgentValue()
  protected readonly rows = computed(() =>
    (this.v.data()?.rows ?? []).map((r) => ({
      ...r,
      summary: phrases(r.code, r.metrics).slice(0, 2).join(' · ') || this.text.noValue,
      hours: hoursLabel(r.minutesSaved) ?? '—',
      negative: isLoss(r),
      noRevenue: this.text.noRevenue(r.licenseSource ? (this.text.sources[r.licenseSource] ?? r.licenseSource) : this.text.noLicense),
    })),
  )
  protected readonly idle = computed(() => {
    const names = new Map((this.v.data()?.rows ?? []).map((r) => [r.code, r.name]))
    return (this.v.data()?.idle ?? []).map((i) => ({ ...i, name: names.get(i.code) ?? i.code }))
  })
  protected pick(event: Event) {
    this.v.setMonth((event.target as HTMLInputElement).value)
  }
  protected checked(event: Event) {
    return (event.target as HTMLInputElement).checked
  }
}
