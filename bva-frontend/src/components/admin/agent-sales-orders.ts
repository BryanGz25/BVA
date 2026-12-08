import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminCard, AdminTable, Badge } from './admin-card'
import { PanelState } from '../panel/panel-state'
import { SelectField } from './live-ui'
import type { AgentSalesFilters } from '../../hooks/useAgentSalesFilters'
import type { AgentSales } from '../../services/adminAgentSalesService'
import { filterSales } from '../../utils/agentSales'
import { date, money } from '../../utils/agentStore'
import { adminAgentSales, agentStore } from '../../content/es'

const STATUSES = ['review', 'pending', 'paid', 'failed', 'expired', 'cancelled', 'refunded'] as const

/** Compras recientes; las que quedan «En revisión» muestran el motivo. */
@Component({
  selector: 'bva-agent-sales-orders',
  imports: [AdminCard, AdminTable, Badge, PanelState, SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.orders" [lead]="text.ordersLead">
      <div class="mb-4 max-w-xs">
        <bva-select-field [label]="text.orderStatus" [value]="f().orderStatus()" (changed)="f().setOrderStatus($event)">
          <option value="">{{ text.all }}</option>
          @for (id of statuses; track id) { <option [value]="id">{{ store.status[id] }}</option> }
        </bva-select-field>
      </div>
      <bva-panel-state [loading]="false" [error]="false" [empty]="rows().length === 0" [emptyText]="store.empty" />
      @if (rows().length > 0) {
        <bva-admin-table [head]="head" [rows]="rows()">
          <ng-template let-o>
            <td><span class="font-semibold">{{ o.tenantName }}</span></td>
            <td>{{ product(o.productCode) }}</td>
            <td>{{ money(o.total) }}</td>
            <td>{{ date(o.createdAt) }}</td>
            <td>
              <div class="grid gap-1">
                <span><bva-badge [label]="statusNames[o.status]" /></span>
                @if (o.reviewReason) {
                  <span class="text-xs text-dim">{{ o.reviewReason }}</span>
                }
              </div>
            </td>
          </ng-template>
        </bva-admin-table>
      }
    </bva-admin-card>
  `,
})
export class AgentSalesOrders {
  readonly data = input.required<AgentSales>()
  readonly f = input.required<AgentSalesFilters>()
  protected readonly text = adminAgentSales
  protected readonly store = agentStore
  protected readonly statusNames: Record<string, string> = agentStore.status
  protected readonly statuses = STATUSES
  protected readonly head = [...adminAgentSales.orderHead]
  protected readonly money = money
  protected readonly date = date
  protected readonly rows = computed(() => filterSales(this.data().orders, { company: this.f().company(), status: this.f().orderStatus() }))
  protected product(code: string) {
    return this.data().products.find((p) => p.code === code)?.name ?? code
  }
}
