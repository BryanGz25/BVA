import { ChangeDetectionStrategy, Component } from '@angular/core'
import { AdminCard, AdminTable, StatTiles } from './admin-card'
import { PanelState } from '../panel/panel-state'
import { useAdminRevenue } from '../../hooks/useAdminBilling'
import { formatAmount, monthLabel } from '../../utils/billingForm'
import { adminLive } from '../../content/es'

/** Ingresos reales por moneda: recurrente, cobrado por mes y pendiente. */
@Component({
  selector: 'bva-live-revenue',
  imports: [AdminCard, AdminTable, StatTiles, PanelState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (r.data(); as data) {
      <div class="grid gap-6">
        @for (c of data.currencies; track c.currency) {
          <div class="grid gap-4">
            <bva-stat-tiles [items]="tiles(c)" />
            <bva-admin-card [title]="text.revenueTitle(c.currency)" [lead]="text.revenueLead">
              <bva-admin-table [head]="head" [rows]="c.byMonth">
                <ng-template let-m>
                  <td>{{ month(m.month) }}</td>
                  <td>{{ amount(m.total, c.currency) }}</td>
                </ng-template>
              </bva-admin-table>
            </bva-admin-card>
          </div>
        }
      </div>
    } @else {
      <bva-panel-state [loading]="r.loading()" [error]="r.error()" [empty]="false" emptyText="" (retry)="r.reload()" />
    }
  `,
})
export class LiveRevenue {
  protected readonly text = adminLive.billing
  protected readonly head = [...adminLive.billing.revenueHead]
  protected readonly month = monthLabel
  protected readonly amount = formatAmount
  protected readonly r = useAdminRevenue()

  protected tiles(c: { currency: string; monthlyRecurring: string; collectedThisMonth: string; pending: string; activeSubscriptions: number }) {
    return [
      { label: this.text.mrr, value: formatAmount(c.monthlyRecurring, c.currency) },
      { label: this.text.collected, value: formatAmount(c.collectedThisMonth, c.currency) },
      { label: this.text.pendingTotal, value: formatAmount(c.pending, c.currency) },
      { label: this.text.activeCount, value: String(c.activeSubscriptions) },
    ]
  }
}
