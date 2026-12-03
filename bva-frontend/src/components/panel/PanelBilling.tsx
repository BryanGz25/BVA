import AdminCard, { FilterChips } from '../admin/AdminCard'
import PanelState from './PanelState'
import BillingStanding from './BillingStanding'
import { BillingInvoice, BillingPayments } from './BillingInvoice'
import Button from '../ui/Button'
import { hasWhatsapp, whatsappUrl } from '../../config/site'
import { billing as text } from '../../content/es'
import type { BillingApi } from '../../hooks/useBillingStatement'
import type { InvoiceMode } from '../../utils/billingStatement'

const MODES: { id: InvoiceMode; label: string }[] = [
  { id: 'junta', label: text.mode.junta },
  { id: 'separada', label: text.mode.separada },
]

/**
 * Facturación de la empresa: si está al día, lo que paga al mes, la factura junta o separada
 * (página y módulos / agentes), los pagos y los atajos para contratar más.
 */
export default function PanelBilling({ api, company }: { api: BillingApi; company: string }) {
  const { data, loading, error, reload } = api
  return (
    <AdminCard title={text.title} lead={text.lead}>
      {!data ? (
        <PanelState loading={loading} error={error} empty={false} emptyText="" onRetry={reload} />
      ) : (
        <div className="grid gap-8">
          <BillingStanding statement={data} />
          <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <FilterChips options={MODES} value={api.mode} onChange={api.setMode} label={text.mode.label} />
            <Button variant="secondary" onClick={api.print}>{text.actions.print}</Button>
          </div>
          <BillingInvoice sections={api.sections} total={data.totals.monthly} />
          <section aria-label={text.payments} className="grid gap-2">
            <h3 className="text-sm font-semibold">{text.payments}</h3>
            <BillingPayments payments={data.payments} />
          </section>
          <div className="flex flex-col gap-2 print:hidden">
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => api.goTo('agentes')} disabled={!api.contract}>{text.actions.agents}</Button>
              <Button variant="secondary" onClick={() => api.goTo('modulos')} disabled={!api.contract}>{text.actions.modules}</Button>
              {!api.contract && hasWhatsapp && (
                <Button variant="ghost" href={whatsappUrl(text.actions.payMessage(company))}>{text.actions.pay} ↗</Button>
              )}
            </div>
            {!api.contract && <p className="text-sm text-dim">{text.actions.blocked}</p>}
          </div>
        </div>
      )}
    </AdminCard>
  )
}
