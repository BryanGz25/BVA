import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core'
import { LivePayments } from './live-payments'
import { LiveSubscriptions } from './live-subscriptions'

/**
 * Cobros de una empresa: su suscripción y sus pagos. Un cambio en una lista vuelve a leer la otra
 * (confirmar un pago puede renovar el periodo).
 */
@Component({
  selector: 'bva-live-company-billing',
  imports: [LiveSubscriptions, LivePayments],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="grid gap-6">
      @for (k of [subscriptions()]; track k) {
        <bva-live-subscriptions [tenantId]="tenantId()" (changed)="payments.update(bump)" />
      }
      @for (k of [payments()]; track k) {
        <bva-live-payments [tenantId]="tenantId()" (changed)="subscriptions.update(bump)" />
      }
    </div>
  `,
})
export class LiveCompanyBilling {
  readonly tenantId = input.required<string>()
  protected readonly subscriptions = signal(0)
  protected readonly payments = signal(0)
  protected readonly bump = (n: number) => n + 1
}
