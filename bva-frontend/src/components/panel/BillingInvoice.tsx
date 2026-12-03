import { Table } from '../admin/AdminCard'
import { billing as text } from '../../content/es'
import type { Statement, StatementLine } from '../../services/billingService'
import type { InvoiceSection } from '../../utils/billingStatement'
import { day, money, valueLabel } from '../../utils/crm'

const concept = (line: StatementLine) => (
  <span className="flex flex-col">
    <span className="font-semibold text-fg">{line.concept === 'plan' ? `Plan ${valueLabel(line.label)}` : line.label}</span>
    {line.detail && <span className="text-xs text-dim">{line.detail}</span>}
    {line.cycle === 'yearly' && <span className="text-xs text-dim">{text.yearly(money(line.amount))}</span>}
  </span>
)

const renews = (line: StatementLine) => (line.cancelAtPeriodEnd ? <span className="text-xs text-dim">{text.endsAtPeriod}</span> : day(line.periodEnd))

/** La factura del mes: una sola tabla o una por concepto, con su subtotal y el total. */
export function BillingInvoice({ sections, total }: { sections: InvoiceSection[]; total: number }) {
  if (!sections.length) return <p className="text-sm text-dim">{text.empty}</p>
  return (
    <div className="grid gap-6">
      {sections.map((section) => (
        <section key={section.id} aria-label={text.sections[section.id]} className="grid gap-2">
          <h3 className="text-xs font-semibold tracking-wide text-dim uppercase">{text.sections[section.id]}</h3>
          <Table
            paginate={false}
            head={[...text.head]}
            rows={section.lines.map((l) => [concept(l), renews(l), text.statuses[l.status] ?? l.status, <span className="font-semibold tabular-nums">{money(l.monthly)}</span>])}
          />
          {sections.length > 1 && (
            <p className="flex justify-between border-t border-edge pt-2 text-sm">
              <span className="text-dim">{text.subtotal}</span>
              <span className="font-semibold tabular-nums">{money(section.subtotal)}</span>
            </p>
          )}
        </section>
      ))}
      <p className="flex items-baseline justify-between rounded-md bg-subtle px-4 py-3">
        <span className="font-display text-lg font-semibold">{text.total}</span>
        <span className="font-display text-2xl font-bold tabular-nums">{money(total)}</span>
      </p>
      <p className="text-xs text-dim">{text.note}</p>
    </div>
  )
}

/** Pagos del plan y de los agentes en una sola lista, del más reciente al más viejo. */
export function BillingPayments({ payments }: { payments: Statement['payments'] }) {
  if (!payments.length) return <p className="text-sm text-dim">{text.noPayments}</p>
  return (
    <Table
      head={[...text.paymentsHead]}
      rows={payments.map((p) => [
        day(p.date),
        p.concept === 'plan' ? `Plan ${valueLabel(p.label)}` : text.conceptAgents,
        text.paymentStatuses[p.status] ?? p.status,
        <span className="tabular-nums">{money(p.amount)}</span>,
      ])}
    />
  )
}
