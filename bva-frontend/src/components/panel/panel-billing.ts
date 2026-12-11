import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { PanelState } from './panel-state'
import { BillingStanding } from './billing-standing'
import { BillingInvoice, BillingPayments } from './billing-invoice'
import { Button } from '../ui/button'
import { FilterChips } from '../ui/filter-chips'
import { hasWhatsapp, whatsappUrl } from '../../config/site'
import { billing as text } from '../../content/es'
import { day } from '../../utils/crm'
import type { BillingApi } from '../../hooks/useBillingStatement'
import type { InvoiceMode } from '../../utils/billingStatement'

/**
 * Facturación de la empresa: si está al día, lo que paga al mes, la factura junta o separada
 * (página y módulos / agentes), los pagos y los atajos para contratar más.
 */
@Component({
  selector: 'bva-panel-billing',
  imports: [AdminCard, PanelState, BillingStanding, BillingInvoice, BillingPayments, Button, FilterChips],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      @if (api().data(); as data) {
        <div class="grid gap-8">
          <bva-billing-standing [statement]="data" />
          <div class="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <bva-filter-chips [options]="modes" [value]="api().mode()" [label]="text.mode.label" (changed)="api().setMode($any($event))" />
            <bva-button variant="secondary" (click)="api().print()">{{ text.actions.print }}</bva-button>
          </div>
          <bva-billing-invoice [sections]="api().sections()" [total]="data.totals.monthly" />
          <section [attr.aria-label]="text.payments" class="grid gap-2">
            <h3 class="text-sm font-semibold">{{ text.payments }}</h3>
            <bva-billing-payments [payments]="data.payments" />
          </section>
          @if (data.paypal; as pp) {
            <section [attr.aria-label]="text.actions.paypal(pp.amount)" class="grid gap-2 rounded-md border border-edge bg-subtle p-4 print:hidden">
              @if (pp.payable) {
                <div>
                  <bva-button [disabled]="api().paypalBusy()" (click)="api().payWithPaypal()">{{ text.actions.paypal(pp.amount) }}</bva-button>
                </div>
                <p class="text-sm text-dim">{{ text.actions.paypalNote(pp.crcPerUsd, day(pp.periodEnd)) }}</p>
              } @else {
                <p class="text-sm text-dim">{{ text.actions.paypalLater(day(pp.opensOn)) }}</p>
              }
              <p role="status" class="text-sm">{{ api().paypalMessage() }}</p>
            </section>
          }
          <div class="flex flex-col gap-2 print:hidden">
            <div class="flex flex-wrap gap-3">
              <bva-button [disabled]="!api().contract()" (click)="api().goTo('agentes')">{{ text.actions.agents }}</bva-button>
              <bva-button variant="secondary" [disabled]="!api().contract()" (click)="api().goTo('modulos')">{{ text.actions.modules }}</bva-button>
              @if (!api().contract() && whatsapp) {
                <bva-button variant="ghost" [href]="pay()">{{ text.actions.pay }} ↗</bva-button>
              }
            </div>
            @if (!api().contract()) {
              <p class="text-sm text-dim">{{ text.actions.blocked }}</p>
            }
          </div>
        </div>
      } @else {
        <bva-panel-state [loading]="api().loading()" [error]="api().error()" (retry)="api().reload()" />
      }
    </bva-admin-card>
  `,
})
export class PanelBilling {
  readonly api = input.required<BillingApi>()
  readonly company = input.required<string>()
  protected readonly text = text
  protected readonly whatsapp = hasWhatsapp
  protected readonly day = day
  protected readonly modes: { id: InvoiceMode; label: string }[] = [
    { id: 'junta', label: text.mode.junta },
    { id: 'separada', label: text.mode.separada },
  ]
  protected readonly pay = () => whatsappUrl(text.actions.payMessage(this.company()))
}
