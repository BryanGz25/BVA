import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { AdminCard, AdminTable } from './admin-card'
import { PanelState } from '../panel/panel-state'
import type { IdleLicense } from '../../services/agentValueService'
import { date } from '../../utils/agentStore'
import { adminAgentValue } from '../../content/es'

/** Licencias activas sin ejecuciones en los últimos días: clientes en riesgo. */
@Component({
  selector: 'bva-agent-value-idle',
  imports: [AdminCard, AdminTable, PanelState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.idleTitle(days())" [lead]="text.idleLead">
      <bva-panel-state [loading]="false" [error]="false" [empty]="rows().length === 0" [emptyText]="text.idleEmpty" />
      @if (rows().length > 0) {
        <bva-admin-table [head]="head" [rows]="rows()">
          <ng-template let-r>
            <td><span class="font-semibold">{{ r.tenantName }}</span></td>
            <td>{{ r.name }}</td>
            <td>{{ text.sources[r.licenseSource] ?? r.licenseSource }}</td>
            <td>{{ date(r.activeFrom) }}</td>
            <td>{{ r.lastRunAt ? date(r.lastRunAt) : text.never }}</td>
          </ng-template>
        </bva-admin-table>
      }
    </bva-admin-card>
  `,
})
export class AgentValueIdle {
  readonly rows = input.required<readonly (IdleLicense & { name: string })[]>()
  readonly days = input.required<number>()
  protected readonly text = adminAgentValue
  protected readonly head = [...adminAgentValue.idleHead]
  protected readonly date = date
}
