import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { AdminTable, Badge } from './admin-card'
import { admin } from '../../content/es'
import type { DemoTenant } from '../../config/adminDemo'
import { formatColones } from '../../utils/pricing'
import { formatDate, type Payment } from '../../utils/adminBilling'

/** Tabla de pagos con su estado; los pendientes se pueden marcar como pagados. */
@Component({
  selector: 'bva-admin-payment-table',
  imports: [AdminTable, Badge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-table [head]="head()" [rows]="payments()">
      <ng-template let-p>
        <td><span class="whitespace-nowrap">{{ date(p.date) }}</span></td>
        @if (showCompany()) {
          <td>{{ nameOf(p.tenantId) }}</td>
        }
        <td>{{ concept[p.billing] }}</td>
        <td>{{ p.method }}</td>
        <td><span class="font-semibold whitespace-nowrap">{{ colones(p.amount) }}</span></td>
        <td><bva-badge [label]="p.status" /></td>
        <td>
          @if (p.status === 'Pendiente') {
            <button type="button" (click)="markPaid.emit(p.id)" class="min-h-9 cursor-pointer rounded-md border border-success px-3 text-xs font-semibold text-success transition-colors hover:bg-success hover:text-white">{{ text.markPaid }}</button>
          }
        </td>
      </ng-template>
    </bva-admin-table>
  `,
})
export class AdminPaymentTable {
  readonly payments = input.required<readonly Payment[]>()
  readonly tenants = input.required<readonly DemoTenant[]>()
  /** En el detalle de una empresa no hace falta repetir su nombre. */
  readonly showCompany = input(true)
  readonly markPaid = output<number>()
  protected readonly text = admin.payments
  protected readonly concept: Record<string, string> = admin.payments.concept
  protected readonly colones = formatColones
  protected readonly date = formatDate
  protected readonly head = computed(() => (this.showCompany() ? [...this.text.head] : this.text.head.filter((h) => h !== 'Empresa')))
  protected nameOf(id: number) {
    return this.tenants().find((t) => t.id === id)?.name ?? '—'
  }
}
