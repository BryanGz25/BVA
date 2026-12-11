import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { AdminCard } from './admin-card'
import { BTN_LINE, BTN_MAIN, Feedback, InputField, SelectField } from './live-ui'
import { useRegisterPayment } from '../../hooks/useAdminBilling'
import type { ApiSubscription } from '../../services/adminBillingService'
import { adminLive } from '../../content/es'

/** Registro manual de un pago; si se marca, adelanta el periodo. */
@Component({
  selector: 'bva-live-register-payment',
  imports: [AdminCard, Feedback, InputField, SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.paymentTitle(subscription().tenant ?? '')" [lead]="text.paymentLead">
      <form novalidate (submit)="submit($event)" class="grid items-end gap-3 sm:grid-cols-3">
        <bva-input-field [label]="text.amount(subscription().currency)" type="number" [value]="p.form().amount" (changed)="p.change('amount', $event)" />
        <bva-select-field [label]="text.method" [value]="p.form().method" (changed)="p.change('method', $event)">
          @for (o of methods; track o[0]) { <option [value]="o[0]">{{ o[1] }}</option> }
        </bva-select-field>
        <bva-select-field [label]="text.status" [value]="p.form().status" (changed)="p.change('status', $event)">
          @for (o of statuses; track o[0]) { <option [value]="o[0]">{{ o[1] }}</option> }
        </bva-select-field>
        <bva-input-field [label]="text.date" type="date" [value]="p.form().paidOn" (changed)="p.change('paidOn', $event)" />
        <bva-input-field [label]="text.reference" [value]="p.form().reference" (changed)="p.change('reference', $event)" />
        @if (p.form().status === 'paid') {
          <label class="flex min-h-10 items-center gap-2 text-sm font-semibold">
            <input type="checkbox" [checked]="p.form().renew" (change)="p.change('renew', $any($event.target).checked)" />
            {{ text.renew }}
          </label>
        }
        <div class="flex gap-2 sm:col-span-3">
          <button type="submit" [disabled]="p.busy()" [class]="main + ' min-h-10'">{{ text.savePayment }}</button>
          <button type="button" (click)="closed.emit()" [class]="line + ' min-h-10'">{{ text.close }}</button>
        </div>
        <div class="sm:col-span-3"><bva-feedback [state]="p.state()" /></div>
      </form>
    </bva-admin-card>
  `,
})
export class LiveRegisterPayment {
  readonly subscription = input.required<ApiSubscription>()
  readonly saved = output<void>()
  readonly closed = output<void>()
  protected readonly text = adminLive.billing
  protected readonly methods = Object.entries(adminLive.billing.acceptedMethods)
  protected readonly statuses = Object.entries(adminLive.billing.paymentStatuses)
  protected readonly main = BTN_MAIN
  protected readonly line = BTN_LINE
  protected readonly p = useRegisterPayment(() => this.subscription(), () => this.saved.emit())

  protected submit(event: Event) {
    event.preventDefault()
    void this.p.save()
  }
}
