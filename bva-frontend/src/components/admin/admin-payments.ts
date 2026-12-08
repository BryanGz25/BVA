import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { AdminCard, StatTiles } from './admin-card'
import { AdminPaymentTable } from './admin-payment-table'
import { FilterChips } from '../ui/filter-chips'
import { admin } from '../../content/es'
import { usePaymentFilter, type PaymentFilter } from '../../hooks/useAdminFilters'
import type { DemoTenant } from '../../config/adminDemo'
import { formatColones } from '../../utils/pricing'
import type { Payment } from '../../utils/adminBilling'

const sum = (list: readonly Payment[]) => list.reduce((s, p) => s + p.amount, 0)

/** Pagos: lo cobrado este mes, lo pendiente y lo rechazado, y el historial con filtro por estado. */
@Component({
  selector: 'bva-admin-payments',
  imports: [AdminCard, StatTiles, AdminPaymentTable, FilterChips],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="grid gap-6">
      <bva-stat-tiles [items]="tiles()" />
      <bva-admin-card [title]="text.title" [lead]="text.lead">
        <div class="mb-4">
          <bva-filter-chips [options]="options()" [value]="f.filter()" [label]="text.title" (changed)="f.setFilter($any($event))" />
        </div>
        <bva-admin-payment-table [payments]="f.visible()" [tenants]="tenants()" (markPaid)="markPaid.emit($event)" />
      </bva-admin-card>
    </div>
  `,
})
export class AdminPayments {
  readonly payments = input.required<readonly Payment[]>()
  readonly tenants = input.required<readonly DemoTenant[]>()
  readonly today = input.required<string>()
  readonly markPaid = output<number>()
  protected readonly text = admin.payments
  protected readonly f = usePaymentFilter(() => this.payments())
  protected readonly options = computed(() =>
    (Object.keys(this.text.filters) as PaymentFilter[]).map((id) => ({ id, label: this.text.filters[id], count: this.f.count(id) })),
  )
  protected readonly tiles = computed(() => {
    const month = this.today().slice(0, 7)
    const list = this.payments()
    return [
      { label: this.text.collected, value: formatColones(sum(list.filter((p) => p.status === 'Pagado' && p.date.startsWith(month)))) },
      { label: this.text.pending, value: formatColones(sum(list.filter((p) => p.status === 'Pendiente'))) },
      { label: this.text.rejected, value: String(this.f.count('Rechazado')) },
      { label: admin.stats.pending, value: String(this.f.count('Pendiente')) },
    ]
  })
}
