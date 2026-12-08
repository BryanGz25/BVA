import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { AdminCard, AdminTable, Badge } from './admin-card'
import { LiveNewSubscription } from './live-new-subscription'
import { LiveRegisterPayment } from './live-register-payment'
import { PanelState } from '../panel/panel-state'
import { BTN_LINE, BTN_MAIN, Feedback, Pager, SelectField, formatDay } from './live-ui'
import { useAdminSubscriptions } from '../../hooks/useAdminBilling'
import { formatAmount } from '../../utils/billingForm'
import { adminLive, subscriptionConfirmation } from '../../content/es'

/** Suscripciones reales: estado, próximo vencimiento, pagos y alta. */
@Component({
  selector: 'bva-live-subscriptions',
  imports: [AdminCard, AdminTable, Badge, LiveNewSubscription, LiveRegisterPayment, PanelState, Feedback, Pager, SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="grid gap-6">
      <bva-admin-card [title]="text.subscriptionsTitle" [lead]="text.subscriptionsLead">
        <div [class]="tenantId() ? 'hidden' : 'mb-4 grid max-w-md gap-3 sm:grid-cols-2'">
          <bva-select-field [label]="text.status" [value]="s.status()" (changed)="s.filter($event)">
            <option value="">{{ text.all }}</option>
            @for (o of statuses; track o[0]) { <option [value]="o[0]">{{ o[1] }}</option> }
          </bva-select-field>
          <bva-select-field [label]="text.due" [value]="s.due()" (changed)="s.filterDue($event)">
            <option value="">{{ text.all }}</option>
            @for (o of dues; track o[0]) { <option [value]="o[0]">{{ o[1] }}</option> }
          </bva-select-field>
        </div>
        <bva-panel-state [loading]="s.loading() && !s.data()" [error]="s.error()" [empty]="!s.loading() && !s.error() && items().length === 0" [emptyText]="text.noSubscriptions" (retry)="s.reload()" />
        <bva-feedback [state]="s.state()" />
        @if (!s.error() && items().length > 0) {
          <bva-admin-table [paginate]="false" [head]="head" [rows]="items()">
            <ng-template let-row>
              <td><span class="font-semibold">{{ row.tenant }}</span></td>
              <td>{{ planNames[row.plan] }} · {{ cycleNames[row.billingCycle] }}</td>
              <td>{{ amount(row.price, row.currency) }}</td>
              <td>{{ day(row.currentPeriodEnd + 'T12:00:00') }}</td>
              <td><bva-badge [label]="subscriptionNames[row.status]" /></td>
              <td>
                <div class="flex flex-wrap gap-2">
                  <button type="button" (click)="s.setPaying(row)" [attr.aria-label]="text.addPayment + ': ' + row.tenant" [class]="main">{{ text.addPayment }}</button>
                  @if (s.cancelling()?.id === row.id) {
                    <div role="alertdialog" [attr.aria-label]="confirmation.question" class="flex flex-wrap items-center gap-2">
                      <span class="text-xs font-semibold">{{ confirmation.question }}</span>
                      <button type="button" [disabled]="s.busy()" (click)="s.toggle(row)" [class]="main">{{ confirmation.yes }}</button>
                      <button type="button" [disabled]="s.busy()" (click)="s.setCancelling(null)" [class]="line">{{ confirmation.no }}</button>
                    </div>
                  } @else {
                    <button type="button" [disabled]="s.busy()" (click)="row.status === 'cancelled' ? s.toggle(row) : s.setCancelling(row)" [attr.aria-label]="(row.status === 'cancelled' ? text.reactivate : text.cancel) + ': ' + row.tenant" [class]="line">
                      {{ row.status === 'cancelled' ? text.reactivate : text.cancel }}
                    </button>
                  }
                </div>
              </td>
            </ng-template>
          </bva-admin-table>
        }
        <bva-pager [page]="s.page()" [pages]="s.pages()" (changed)="s.setPage($event)" />
      </bva-admin-card>
      @if (s.paying(); as sub) {
        @for (k of [sub.id]; track k) {
          <bva-live-register-payment [subscription]="sub" (saved)="s.paid()" (closed)="s.setPaying(null)" />
        }
      }
      @if (canCreate()) {
        <bva-admin-card [title]="text.newTitle" [lead]="text.newLead">
          <bva-live-new-subscription [tenantId]="tenantId()" (created)="created()" />
        </bva-admin-card>
      }
    </div>
  `,
})
export class LiveSubscriptions {
  readonly initial = input<string>()
  readonly tenantId = input<string>()
  readonly changed = output<void>()
  protected readonly text = adminLive.billing
  protected readonly planNames: Record<string, string> = adminLive.billing.plans
  protected readonly cycleNames: Record<string, string> = adminLive.billing.cycles
  protected readonly subscriptionNames: Record<string, string> = adminLive.billing.subscriptionStatuses
  protected readonly confirmation = subscriptionConfirmation
  protected readonly head = [...adminLive.billing.subscriptionHead]
  protected readonly statuses = Object.entries(adminLive.billing.subscriptionStatuses)
  protected readonly dues = Object.entries(adminLive.billing.dueOptions)
  protected readonly main = BTN_MAIN
  protected readonly line = BTN_LINE
  protected readonly day = formatDay
  protected readonly amount = formatAmount
  protected readonly s = useAdminSubscriptions(() => this.initial(), () => this.tenantId(), () => this.changed.emit())
  protected readonly items = computed(() => this.s.data()?.items ?? [])
  // En la ficha de una empresa solo se ofrece el alta si no tiene una suscripción sin cancelar.
  protected readonly canCreate = computed(
    () => !this.tenantId() || (!this.s.loading() && !this.s.error() && this.items().every((row) => row.status === 'cancelled')),
  )

  protected created() {
    this.s.reload()
    this.changed.emit()
  }
}
