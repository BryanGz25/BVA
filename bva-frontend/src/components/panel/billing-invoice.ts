import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { AdminTable } from '../admin/admin-card'
import { billing as text } from '../../content/es'
import type { Statement, StatementLine } from '../../services/billingService'
import type { InvoiceSection } from '../../utils/billingStatement'
import { day, money, valueLabel } from '../../utils/crm'

/** La factura del mes: una sola tabla o una por concepto, con su subtotal y el total. */
@Component({
  selector: 'bva-billing-invoice',
  imports: [AdminTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (!sections().length) {
      <p class="text-sm text-dim">{{ text.empty }}</p>
    } @else {
      <div class="grid gap-6">
        @for (section of sections(); track section.id) {
          <section [attr.aria-label]="text.sections[section.id]" class="grid gap-2">
            <h3 class="text-xs font-semibold tracking-wide text-dim uppercase">{{ text.sections[section.id] }}</h3>
            <bva-admin-table [paginate]="false" [head]="head" [rows]="section.lines">
              <ng-template let-l>
                <td>
                  <span class="flex flex-col">
                    <span class="font-semibold text-fg">{{ l.concept === 'plan' ? 'Plan ' + label(l.label) : l.label }}</span>
                    @if (l.detail) {
                      <span class="text-xs text-dim">{{ l.detail }}</span>
                    }
                    @if (l.cycle === 'yearly') {
                      <span class="text-xs text-dim">{{ text.yearly(money(l.amount)) }}</span>
                    }
                  </span>
                </td>
                <td>
                  @if (l.cancelAtPeriodEnd) {
                    <span class="text-xs text-dim">{{ text.endsAtPeriod }}</span>
                  } @else {
                    {{ day(l.periodEnd) }}
                  }
                </td>
                <td>{{ status(l) }}</td>
                <td><span class="font-semibold tabular-nums">{{ money(l.monthly) }}</span></td>
              </ng-template>
            </bva-admin-table>
            @if (sections().length > 1) {
              <p class="flex justify-between border-t border-edge pt-2 text-sm">
                <span class="text-dim">{{ text.subtotal }}</span>
                <span class="font-semibold tabular-nums">{{ money(section.subtotal) }}</span>
              </p>
            }
          </section>
        }
        <p class="flex items-baseline justify-between rounded-md bg-subtle px-4 py-3">
          <span class="font-display text-lg font-semibold">{{ text.total }}</span>
          <span class="font-display text-2xl font-bold tabular-nums">{{ money(total()) }}</span>
        </p>
        <p class="text-xs text-dim">{{ text.note }}</p>
      </div>
    }
  `,
})
export class BillingInvoice {
  readonly sections = input.required<InvoiceSection[]>()
  readonly total = input.required<number>()
  protected readonly text = text
  protected readonly head = [...text.head]
  protected readonly money = money
  protected readonly day = day
  protected readonly label = (v: string) => valueLabel(v)
  protected readonly status = (l: StatementLine) => (text.statuses as Record<string, string>)[l.status] ?? l.status
}

/** Pagos del plan y de los agentes en una sola lista, del más reciente al más viejo. */
@Component({
  selector: 'bva-billing-payments',
  imports: [AdminTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (!payments().length) {
      <p class="text-sm text-dim">{{ text.noPayments }}</p>
    } @else {
      <bva-admin-table [head]="head" [rows]="payments()">
        <ng-template let-p>
          <td>{{ day(p.date) }}</td>
          <td>{{ p.concept === 'plan' ? 'Plan ' + label(p.label) : text.conceptAgents }}</td>
          <td>{{ status(p.status) }}</td>
          <td><span class="tabular-nums">{{ money(p.amount) }}</span></td>
        </ng-template>
      </bva-admin-table>
    }
  `,
})
export class BillingPayments {
  readonly payments = input.required<Statement['payments']>()
  protected readonly text = text
  protected readonly head = [...text.paymentsHead]
  protected readonly money = money
  protected readonly day = day
  protected readonly label = (v: string) => valueLabel(v)
  protected readonly status = (s: string) => (text.paymentStatuses as Record<string, string>)[s] ?? s
}
