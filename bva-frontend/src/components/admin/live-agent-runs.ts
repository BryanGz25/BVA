import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { AdminCard, AdminTable } from './admin-card'
import { PanelState } from '../panel/panel-state'
import { BTN_LINE, InputField, SelectField, formatMoment } from './live-ui'
import { useAdminRuns } from '../../hooks/useAdminSupport'
import { adminLive, adminSupport } from '../../content/es'

@Component({
  selector: 'bva-live-agent-runs',
  imports: [AdminCard, AdminTable, PanelState, InputField, SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.runsTitle" [lead]="text.runsLead">
      <div class="mb-4 flex flex-wrap gap-3">
        <bva-input-field [label]="text.tenantFilter" [value]="runs.filters().tenantId" (changed)="runs.filter('tenantId', $event)" />
        <bva-input-field [label]="text.agentFilter" [value]="runs.filters().agent" (changed)="runs.filter('agent', $event)" />
        <bva-select-field [label]="text.resultFilter" [value]="runs.filters().result" (changed)="runs.filter('result', $event)">
          <option value="">{{ text.all }}</option>
          @for (o of resultOptions; track o[0]) { <option [value]="o[0]">{{ o[1] }}</option> }
        </bva-select-field>
      </div>
      <bva-panel-state [loading]="runs.loading()" [error]="runs.error()" [empty]="!runs.loading() && !runs.error() && !list().length" [emptyText]="text.noRuns" (retry)="runs.reload()" />
      @if (!runs.loading() && !runs.error() && list().length) {
        <bva-admin-table [paginate]="false" [head]="head" [rows]="list()">
          <ng-template let-run>
            <td>{{ moment(run.executedAt) }}</td>
            <td>{{ run.tenantName ?? run.tenantId }}</td>
            <td>{{ run.agent ?? '—' }}</td>
            <td>{{ results[run.result] }}</td>
            <td>{{ run.durationMs }}</td>
          </ng-template>
        </bva-admin-table>
      }
      <div class="mt-4 flex gap-3">
        <button type="button" [class]="line" [disabled]="runs.loading() || !runs.hasPrev()" (click)="runs.prev()">{{ live.prev }}</button>
        <button type="button" [class]="line" [disabled]="runs.loading() || !!runs.error() || list().length < 50" (click)="runs.next()">{{ live.next }}</button>
      </div>
    </bva-admin-card>
  `,
})
export class LiveAgentRuns {
  protected readonly text = adminSupport
  protected readonly live = adminLive
  protected readonly head = [...adminSupport.runHead]
  protected readonly results: Record<string, string> = adminSupport.results
  protected readonly resultOptions = Object.entries(adminSupport.results)
  protected readonly line = BTN_LINE
  protected readonly moment = formatMoment
  protected readonly runs = useAdminRuns()
  protected readonly list = computed(() => this.runs.data()?.runs ?? [])
}
