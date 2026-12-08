import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminCard, AdminTable } from './admin-card'
import { PanelState } from '../panel/panel-state'
import type { AgentSales } from '../../services/adminAgentSalesService'
import { filterSales, quotaUsage } from '../../utils/agentSales'
import { date } from '../../utils/agentStore'
import { adminAgentSales, agentStore } from '../../content/es'

const COLOR = { ok: 'text-dim', high: 'font-semibold text-amber-700 dark:text-amber-300', full: 'font-semibold text-error dark:text-red-300' }

/** Consumo del cupo por empresa y agente, el más gastado primero. */
@Component({
  selector: 'bva-agent-sales-usage',
  imports: [AdminCard, AdminTable, PanelState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.usage" [lead]="text.usageLead">
      <bva-panel-state [loading]="false" [error]="false" [empty]="rows().length === 0" [emptyText]="store.empty" />
      @if (rows().length > 0) {
        <bva-admin-table [head]="head" [rows]="rows()">
          <ng-template let-q>
            <td><span class="font-semibold">{{ q.tenantName }}</span></td>
            <td>{{ q.agentName }}</td>
            <td>{{ store.used(q.usedRuns, q.includedRuns, q.extraRuns) }}</td>
            <td><span [class]="color[q.usage.level]">{{ q.usage.percent }} %</span></td>
            <td>{{ date(q.periodEnd) }}</td>
          </ng-template>
        </bva-admin-table>
      }
    </bva-admin-card>
  `,
})
export class AgentSalesUsage {
  readonly data = input.required<AgentSales>()
  readonly company = input.required<string>()
  protected readonly text = adminAgentSales
  protected readonly store = agentStore
  protected readonly head = [...adminAgentSales.usageHead]
  protected readonly color: Record<string, string> = COLOR
  protected readonly date = date
  protected readonly rows = computed(() =>
    filterSales(this.data().quotas, { company: this.company(), status: '' })
      .map((q) => ({ ...q, usage: quotaUsage(q.usedRuns, q.includedRuns, q.extraRuns) }))
      .sort((a, b) => b.usage.percent - a.usage.percent),
  )
}
