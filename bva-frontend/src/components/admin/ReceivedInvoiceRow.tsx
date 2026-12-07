import { BTN_LINE, formatMoment } from './LiveUi'
import type { InvoiceStatus, ReceivedInvoice } from '../../services/receivedInvoicesService'
import { invoiceDay, invoiceTotal } from '../../utils/receivedInvoices'
import { adminLive } from '../../content/es'

const text = adminLive.invoices
const PILL: Record<InvoiceStatus, string> = {
  pending: 'bg-blue/12 text-blue-strong dark:text-blue-soft',
  reviewed: 'bg-subtle text-fg',
  discarded: 'bg-subtle text-dim line-through',
}

type Props = {
  invoice: ReceivedInvoice
  busy: boolean
  open: { text: string | null } | null
  opening: boolean
  onToggleText: () => void
  onReview: (status: InvoiceStatus) => void
}

/** Una factura del buzón: datos principales, estado y acciones de revisión. */
export default function ReceivedInvoiceRow({ invoice: f, busy, open, opening, onToggleText, onReview }: Props) {
  const pdf = f.format === 'pdf'
  return (
    <li className="grid gap-2 rounded-md border border-edge bg-surface p-4 text-sm text-fg">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="font-semibold wrap-break-word">{f.issuer ?? text.noIssuer}</span>
          <span className="text-xs text-dim">
            {text.formats[f.format]}
            {f.number ? ` · ${text.number} ${f.number}` : ''}
            {f.taxId ? ` · ${text.taxId} ${f.taxId}` : ''}
          </span>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="font-semibold tabular-nums">{invoiceTotal(f.total, f.currency, text.missing)}</span>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${PILL[f.status]}`}>{text.statuses[f.status]}</span>
        </div>
      </div>
      <p className="m-0 text-xs text-dim">
        {text.issued}: {invoiceDay(f.issuedAt, text.missing)} · {text.received}: {formatMoment(f.receivedAt)}
        {f.reviewer && f.reviewedAt ? ` · ${text.reviewedBy(f.reviewer, formatMoment(f.reviewedAt))}` : ''}
      </p>
      {pdf && f.status === 'pending' && <p className="m-0 text-xs text-dim">{text.pdfNote}</p>}
      {open && (
        <pre className="m-0 max-h-72 overflow-auto rounded-md bg-subtle p-3 text-xs whitespace-pre-wrap wrap-break-word">
          {open.text ?? text.textError}
        </pre>
      )}
      <div className="flex flex-wrap gap-2">
        {pdf && f.hasText && (
          <button type="button" className={BTN_LINE} disabled={opening} aria-expanded={!!open} onClick={onToggleText}>
            {opening ? text.loadingText : open ? text.hideText : text.showText}
          </button>
        )}
        {f.status === 'pending' ? (
          <>
            <button type="button" className={BTN_LINE} disabled={busy} onClick={() => onReview('reviewed')}>{text.markReviewed}</button>
            <button type="button" className={BTN_LINE} disabled={busy} onClick={() => onReview('discarded')}>{text.discard}</button>
          </>
        ) : (
          <button type="button" className={BTN_LINE} disabled={busy} onClick={() => onReview('pending')}>{text.reopen}</button>
        )}
      </div>
    </li>
  )
}
