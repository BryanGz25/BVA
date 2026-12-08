import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { BTN_LINE, formatMoment } from './live-ui'
import type { InvoiceStatus, ReceivedInvoice } from '../../services/receivedInvoicesService'
import { invoiceDay, invoiceTotal } from '../../utils/receivedInvoices'
import { adminLive } from '../../content/es'

const PILL: Record<InvoiceStatus, string> = {
  pending: 'bg-blue/12 text-blue-strong dark:text-blue-soft',
  reviewed: 'bg-subtle text-fg',
  discarded: 'bg-subtle text-dim line-through',
}

/** Una factura del buzón: datos principales, estado y acciones de revisión. */
@Component({
  selector: 'bva-received-invoice-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-2 rounded-md border border-edge bg-surface p-4 text-sm text-fg' },
  template: `
    @let f = invoice();
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="flex min-w-0 flex-col gap-0.5">
        <span class="font-semibold wrap-break-word">{{ f.issuer ?? text.noIssuer }}</span>
        <span class="text-xs text-dim">{{ text.formats[f.format] }}{{ f.number ? ' · ' + text.number + ' ' + f.number : '' }}{{ f.taxId ? ' · ' + text.taxId + ' ' + f.taxId : '' }}</span>
      </div>
      <div class="flex flex-col items-end gap-1">
        <span class="font-semibold tabular-nums">{{ total(f) }}</span>
        <span [class]="'rounded-full px-2.5 py-0.5 text-xs font-semibold ' + pill[f.status]">{{ text.statuses[f.status] }}</span>
      </div>
    </div>
    <p class="m-0 text-xs text-dim">
      {{ text.issued }}: {{ day(f.issuedAt) }} · {{ text.received }}: {{ moment(f.receivedAt) }}{{ f.reviewer && f.reviewedAt ? ' · ' + text.reviewedBy(f.reviewer, moment(f.reviewedAt)) : '' }}
    </p>
    @if (f.format === 'pdf' && f.status === 'pending') {
      <p class="m-0 text-xs text-dim">{{ text.pdfNote }}</p>
    }
    @if (open(); as o) {
      <pre class="m-0 max-h-72 overflow-auto rounded-md bg-subtle p-3 text-xs whitespace-pre-wrap wrap-break-word">{{ o.text ?? text.textError }}</pre>
    }
    <div class="flex flex-wrap gap-2">
      @if (f.format === 'pdf' && f.hasText) {
        <button type="button" [class]="line" [disabled]="opening()" [attr.aria-expanded]="!!open()" (click)="toggleText.emit()">{{ opening() ? text.loadingText : open() ? text.hideText : text.showText }}</button>
      }
      @if (f.status === 'pending') {
        <button type="button" [class]="line" [disabled]="busy()" (click)="review.emit('reviewed')">{{ text.markReviewed }}</button>
        <button type="button" [class]="line" [disabled]="busy()" (click)="review.emit('discarded')">{{ text.discard }}</button>
      } @else {
        <button type="button" [class]="line" [disabled]="busy()" (click)="review.emit('pending')">{{ text.reopen }}</button>
      }
    </div>
  `,
})
export class ReceivedInvoiceRow {
  readonly invoice = input.required<ReceivedInvoice>()
  readonly busy = input(false)
  readonly open = input<{ text: string | null } | null>(null)
  readonly opening = input(false)
  readonly toggleText = output<void>()
  readonly review = output<InvoiceStatus>()
  protected readonly text = adminLive.invoices
  protected readonly pill = PILL
  protected readonly line = BTN_LINE
  protected readonly moment = formatMoment
  protected total(f: ReceivedInvoice) {
    return invoiceTotal(f.total, f.currency, this.text.missing)
  }
  protected day(value: string | null) {
    return invoiceDay(value, this.text.missing)
  }
}
