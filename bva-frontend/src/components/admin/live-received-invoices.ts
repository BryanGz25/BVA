import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { AdminCard } from './admin-card'
import { FilterChips } from '../ui/filter-chips'
import { PanelState } from '../panel/panel-state'
import { ReceivedInvoiceRow } from './received-invoice-row'
import { Feedback, Pager } from './live-ui'
import { useReceivedInvoices } from '../../hooks/useReceivedInvoices'
import type { InvoiceStatus } from '../../services/receivedInvoicesService'
import { adminLive } from '../../content/es'

const text = adminLive.invoices

/** Facturas del buzón de BVA (n8n): se revisan, se descartan o vuelven a pendientes. */
@Component({
  selector: 'bva-live-received-invoices',
  imports: [AdminCard, FilterChips, PanelState, ReceivedInvoiceRow, Feedback, Pager],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <div class="mb-4">
        <bva-filter-chips [options]="filters" [value]="a.status()" [label]="text.title" (changed)="a.setStatus($any($event))" />
      </div>
      <div aria-live="polite" class="mb-3"><bva-feedback [state]="a.action.state()" /></div>
      <bva-panel-state [loading]="a.loading()" [error]="a.error()" [empty]="!a.items().length" [emptyText]="text.empty" (retry)="a.reload()" />
      @if (!a.loading() && !a.error() && a.items().length > 0) {
        <ul class="m-0 grid list-none gap-3 p-0">
          @for (invoice of a.items(); track invoice.id) {
            <li class="contents">
              <bva-received-invoice-row
                [invoice]="invoice"
                [busy]="a.action.busy()"
                [open]="a.open()?.id === invoice.id ? a.open() : null"
                [opening]="a.opening() === invoice.id"
                (toggleText)="a.toggleText(invoice.id)"
                (review)="a.review(invoice.id, $event)"
              />
            </li>
          }
        </ul>
      }
      <bva-pager [page]="a.page()" [pages]="a.pages()" (changed)="a.setPage($event)" />
    </bva-admin-card>
  `,
})
export class LiveReceivedInvoices {
  readonly initial = input<string>()
  protected readonly text = text
  protected readonly filters: { id: InvoiceStatus | ''; label: string }[] = [
    { id: 'pending', label: text.filters.pending },
    { id: 'reviewed', label: text.filters.reviewed },
    { id: 'discarded', label: text.filters.discarded },
    { id: '', label: text.filters.all },
  ]
  protected readonly a = useReceivedInvoices(() => this.initial())
}
