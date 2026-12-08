import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { AdminCard, AdminTable, Badge } from './admin-card'
import { PanelState } from '../panel/panel-state'
import { BTN_LINE, BTN_MAIN, Feedback, Pager, SelectField, formatDay } from './live-ui'
import { useAdminPayments } from '../../hooks/useAdminBilling'
import { formatAmount } from '../../utils/billingForm'
import { adminLive } from '../../content/es'

/** Pagos reales: historial y confirmación o rechazo de los pendientes. */
@Component({
  selector: 'bva-live-payments',
  imports: [AdminCard, AdminTable, Badge, PanelState, Feedback, Pager, SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.paymentsTitle" [lead]="text.paymentsLead">
      <div class="mb-4 max-w-xs">
        <bva-select-field [label]="text.status" [value]="p.status()" (changed)="p.filter($event)">
          <option value="">{{ text.all }}</option>
          @for (o of statuses; track o[0]) { <option [value]="o[0]">{{ o[1] }}</option> }
        </bva-select-field>
      </div>
      <bva-panel-state [loading]="p.loading() && !p.data()" [error]="p.error()" [empty]="!p.loading() && !p.error() && items().length === 0" [emptyText]="text.noPayments" (retry)="p.reload()" />
      <bva-feedback [state]="p.state()" />
      @if (!p.error() && items().length > 0) {
        <bva-admin-table [paginate]="false" [head]="head" [rows]="items()">
          <ng-template let-row>
            <td><span class="font-semibold">{{ row.tenant }}</span></td>
            <td>{{ day(row.paidOn + 'T12:00:00') }}</td>
            <td>{{ amount(row.amount, row.currency) }}</td>
            <td>{{ methods[row.method] }}{{ row.reference ? ' · ' + row.reference : '' }}</td>
            <td><bva-badge [label]="paymentNames[row.status]" /></td>
            <td>
              @if (row.status === 'pending') {
                <div class="flex flex-wrap gap-2">
                  <button type="button" [disabled]="p.busy()" (click)="p.resolve(row, 'paid', true)" [attr.aria-label]="text.confirmRenew + ': ' + row.tenant" [class]="main">{{ text.confirmRenew }}</button>
                  <button type="button" [disabled]="p.busy()" (click)="p.resolve(row, 'rejected')" [attr.aria-label]="text.reject + ': ' + row.tenant" [class]="line">{{ text.reject }}</button>
                </div>
              }
            </td>
          </ng-template>
        </bva-admin-table>
      }
      <bva-pager [page]="p.page()" [pages]="p.pages()" (changed)="p.setPage($event)" />
    </bva-admin-card>
  `,
})
export class LivePayments {
  readonly initial = input<string>()
  readonly tenantId = input<string>()
  readonly changed = output<void>()
  protected readonly text = adminLive.billing
  protected readonly methods: Record<string, string> = adminLive.billing.methods
  protected readonly paymentNames: Record<string, string> = adminLive.billing.paymentStatuses
  protected readonly head = [...adminLive.billing.paymentHead]
  protected readonly statuses = Object.entries(adminLive.billing.paymentStatuses)
  protected readonly main = BTN_MAIN
  protected readonly line = BTN_LINE
  protected readonly day = formatDay
  protected readonly amount = formatAmount
  protected readonly p = useAdminPayments(() => this.initial(), () => this.tenantId(), () => this.changed.emit())
  protected readonly items = computed(() => this.p.data()?.items ?? [])
}
