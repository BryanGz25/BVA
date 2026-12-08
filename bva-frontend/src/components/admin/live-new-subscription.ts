import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { BTN_MAIN, Feedback, InputField, SelectField } from './live-ui'
import { useNewSubscription } from '../../hooks/useAdminBilling'
import { adminLive } from '../../content/es'

/** Formulario de una suscripción nueva (una sin cancelar por empresa). */
@Component({
  selector: 'bva-live-new-subscription',
  imports: [Feedback, InputField, SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <form novalidate (submit)="submit($event)" class="grid items-end gap-3 sm:grid-cols-3">
      @if (!tenantId()) {
        <bva-select-field [label]="text.company" [value]="s.form().tenantId" (changed)="s.change('tenantId', $event)">
          <option value="">{{ text.choose }}</option>
          @for (t of s.tenants(); track t.id) {
            <option [value]="'' + t.id">{{ t.name }}</option>
          }
        </bva-select-field>
      }
      <bva-select-field [label]="text.plan" [value]="s.form().plan" (changed)="s.change('plan', $event)">
        @for (o of plans; track o[0]) { <option [value]="o[0]">{{ o[1] }}</option> }
      </bva-select-field>
      <bva-select-field [label]="text.cycle" [value]="s.form().billingCycle" (changed)="s.change('billingCycle', $event)">
        @for (o of cycles; track o[0]) { <option [value]="o[0]">{{ o[1] }}</option> }
      </bva-select-field>
      <bva-select-field [label]="text.status" [value]="s.form().status" (changed)="s.change('status', $event)">
        @for (o of statuses; track o[0]) { <option [value]="o[0]">{{ o[1] }}</option> }
      </bva-select-field>
      <bva-input-field [label]="text.price" type="number" [value]="s.form().price" (changed)="s.change('price', $event)" />
      <bva-input-field [label]="text.start" type="date" [value]="s.form().start" (changed)="s.change('start', $event)" />
      <bva-input-field [label]="text.end" type="date" [value]="s.form().end" (changed)="s.change('end', $event)" />
      <button type="submit" [disabled]="s.busy()" [class]="main + ' min-h-10 sm:col-start-3'">{{ text.create }}</button>
      <div class="sm:col-span-3"><bva-feedback [state]="s.state()" /></div>
    </form>
  `,
})
export class LiveNewSubscription {
  readonly tenantId = input<string>()
  readonly created = output<void>()
  protected readonly text = adminLive.billing
  protected readonly plans = Object.entries(adminLive.billing.plans)
  protected readonly cycles = Object.entries(adminLive.billing.cycles)
  protected readonly statuses = Object.entries(adminLive.billing.subscriptionStatuses)
  protected readonly main = BTN_MAIN
  protected readonly s = useNewSubscription(() => this.created.emit(), () => this.tenantId())

  protected submit(event: Event) {
    event.preventDefault()
    void this.s.create()
  }
}
