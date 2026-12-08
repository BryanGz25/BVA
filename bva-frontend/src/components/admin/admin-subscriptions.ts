import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { AdminCard, AdminTable, Badge, StatTiles } from './admin-card'
import { FilterChips } from '../ui/filter-chips'
import { admin, pricing } from '../../content/es'
import { useSubscriptionFilter, type SubscriptionFilter } from '../../hooks/useAdminFilters'
import type { DemoTenant } from '../../config/adminDemo'
import { formatColones } from '../../utils/pricing'
import { formatDate, monthlyRecurring, planLabel, tenantQuote } from '../../utils/adminBilling'

/** Suscripciones: ingreso recurrente, estado de cada empresa y próximo cobro, con filtro por estado. */
@Component({
  selector: 'bva-admin-subscriptions',
  imports: [AdminCard, AdminTable, Badge, StatTiles, FilterChips],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="grid gap-6">
      <bva-stat-tiles [items]="tiles()" />
      <bva-admin-card [title]="text.title" [lead]="text.lead">
        <div class="mb-4">
          <bva-filter-chips [options]="options()" [value]="f.filter()" [label]="text.title" (changed)="f.setFilter($any($event))" />
        </div>
        <bva-admin-table [head]="head" [rows]="f.visible()">
          <ng-template let-row>
            <td><button type="button" (click)="opened.emit(row.tenant.id)" class="cursor-pointer text-left font-semibold underline-offset-4 hover:underline">{{ row.tenant.name }}</button></td>
            <td>{{ plan(row.tenant) }}</td>
            <td>{{ billingNames[row.tenant.billing] }}</td>
            <td><span class="font-semibold whitespace-nowrap">{{ colones(quote(row.tenant)) }}</span></td>
            <td><span class="whitespace-nowrap">{{ date(row.tenant.nextCharge) }}</span></td>
            <td><bva-badge [label]="row.state" /></td>
          </ng-template>
        </bva-admin-table>
      </bva-admin-card>
    </div>
  `,
})
export class AdminSubscriptions {
  readonly tenants = input.required<readonly DemoTenant[]>()
  readonly today = input.required<string>()
  readonly opened = output<number>()
  protected readonly text = admin.subscriptions
  protected readonly head = [...admin.subscriptions.head]
  protected readonly billingNames: Record<string, string> = pricing.billing
  protected readonly colones = formatColones
  protected readonly date = formatDate
  protected readonly plan = planLabel
  protected readonly f = useSubscriptionFilter(() => this.tenants(), () => this.today())
  protected readonly options = computed(() =>
    (Object.keys(this.text.filters) as SubscriptionFilter[]).map((id) => ({ id, label: this.text.filters[id], count: this.f.count(id) })),
  )
  protected readonly tiles = computed(() => {
    const mrr = monthlyRecurring(this.tenants())
    const c = this.f.count
    return [
      { label: this.text.mrr, value: formatColones(mrr) },
      { label: this.text.arr, value: formatColones(mrr * 12) },
      { label: this.text.active, value: String(c('Al día') + c('Por vencer') + c('Vencida')) },
      { label: this.text.attention, value: String(c('Por vencer') + c('Vencida')) },
    ]
  })
  protected quote(t: DemoTenant) {
    return tenantQuote(t).perMonth
  }
}
