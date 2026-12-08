import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminCard, AdminTable, Badge } from './admin-card'
import { PanelState } from '../panel/panel-state'
import { BTN_LINE, BTN_MAIN, SelectField } from './live-ui'
import type { AgentSalesState } from '../../hooks/useAdminAgentSales'
import type { AgentSalesFilters } from '../../hooks/useAgentSalesFilters'
import type { AgentSales } from '../../services/adminAgentSalesService'
import { filterSales } from '../../utils/agentSales'
import { date, money } from '../../utils/agentStore'
import { adminAgentSales, agentStore } from '../../content/es'

const STATUSES = ['active', 'grace', 'paused', 'cancelled'] as const
type Row = AgentSales['subscriptions'][number]

/** Pausar pide confirmación; reactivar no quita nada y va directo. */
@Component({
  selector: 'bva-agent-sales-subscriptions',
  imports: [AdminCard, AdminTable, Badge, PanelState, SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.subscriptions">
      <div class="mb-4 max-w-xs">
        <bva-select-field [label]="text.subscriptionStatus" [value]="f().subscriptionStatus()" (changed)="f().setSubscriptionStatus($event)">
          <option value="">{{ text.all }}</option>
          @for (id of statuses; track id) { <option [value]="id">{{ store.status[id] }}</option> }
        </bva-select-field>
      </div>
      <bva-panel-state [loading]="false" [error]="false" [empty]="rows().length === 0" [emptyText]="store.empty" (retry)="a().reload()" />
      @if (rows().length > 0) {
        <bva-admin-table [head]="head" [rows]="rows()">
          <ng-template let-sub>
            <td><span class="font-semibold">{{ sub.tenantName }}</span></td>
            <td>{{ names(sub) }}</td>
            <td>{{ money(sub.total) }}</td>
            <td>{{ date(sub.status === 'grace' ? sub.graceUntil : sub.currentPeriodEnd) }}</td>
            <td><bva-badge [label]="statusNames[sub.status]" /></td>
            <td>
              @if (sub.status !== 'cancelled') {
                @if (f().pausing() === sub.id) {
                  <div role="alertdialog" [attr.aria-label]="text.pauseQuestion" class="flex flex-wrap items-center gap-2">
                    <span class="text-xs font-semibold">{{ text.pauseQuestion }}</span>
                    <button type="button" [disabled]="a().busy()" (click)="run(sub, 'pause')" [class]="main">{{ text.pauseYes }}</button>
                    <button type="button" (click)="f().setPausing(null)" [class]="line">{{ text.pauseNo }}</button>
                  </div>
                } @else {
                  <div class="flex flex-wrap gap-2">
                    <button type="button" [disabled]="a().busy()" (click)="sub.status === 'paused' ? run(sub, 'resume') : f().setPausing(sub.id)" [attr.aria-label]="(sub.status === 'paused' ? text.resume : text.pause) + ': ' + sub.tenantName" [class]="line">
                      {{ sub.status === 'paused' ? text.resume : text.pause }}
                    </button>
                    @if (data().purchaseProvider === 'simulated' && sub.provider === 'simulated') {
                      <button type="button" [disabled]="a().busy()" (click)="run(sub, 'simulate', { outcome: 'paid' })" [class]="line">{{ text.paid }}</button>
                      <button type="button" [disabled]="a().busy()" (click)="run(sub, 'simulate', { outcome: 'failed' })" [class]="line">{{ text.failed }}</button>
                    }
                  </div>
                }
              }
            </td>
          </ng-template>
        </bva-admin-table>
      }
    </bva-admin-card>
  `,
})
export class AgentSalesSubscriptions {
  readonly data = input.required<AgentSales>()
  readonly a = input.required<AgentSalesState>()
  readonly f = input.required<AgentSalesFilters>()
  protected readonly text = adminAgentSales
  protected readonly store = agentStore
  protected readonly statusNames: Record<string, string> = agentStore.status
  protected readonly statuses = STATUSES
  protected readonly head = [...adminAgentSales.subscriptionHead]
  protected readonly main = BTN_MAIN
  protected readonly line = BTN_LINE
  protected readonly money = money
  protected readonly date = date
  protected readonly rows = computed(() => filterSales(this.data().subscriptions, { company: this.f().company(), status: this.f().subscriptionStatus() }))
  protected names(sub: Row) {
    return sub.agents.map((x) => x.name).join(', ')
  }
  protected run(sub: Row, path: string, body?: unknown) {
    this.f().setPausing(null)
    void this.a().action(`subscriptions/${sub.id}/${path}`, body)
  }
}
