import AdminCard, { Badge, Table } from './AdminCard'
import LiveNewSubscription from './LiveNewSubscription'
import LiveRegisterPayment from './LiveRegisterPayment'
import PanelState from '../panel/PanelState'
import { BTN_LINE, BTN_MAIN, Feedback, Pager, SelectField, formatDay } from './LiveUi'
import { useAdminSubscriptions } from '../../hooks/useAdminBilling'
import { formatAmount } from '../../utils/billingForm'
import { adminLive, subscriptionConfirmation as confirmation } from '../../content/es'

const { billing: text } = adminLive

/** Suscripciones reales: estado, próximo vencimiento, pagos y alta. */
export default function LiveSubscriptions() {
  const s = useAdminSubscriptions()
  const items = s.data?.items ?? []
  return (
    <div className="grid gap-6">
      <AdminCard title={text.subscriptionsTitle} lead={text.subscriptionsLead}>
        <div className="mb-4 max-w-xs">
          <SelectField label={text.status} value={s.status} onChange={s.filter}>
            <option value="">{text.all}</option>
            {Object.entries(text.subscriptionStatuses).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </SelectField>
        </div>
        <PanelState loading={s.loading && !s.data} error={s.error} empty={!s.loading && !s.error && items.length === 0} emptyText={text.noSubscriptions} onRetry={s.reload} />
        <Feedback state={s.state} />
        {!s.error && items.length > 0 && (
          <Table paginate={false}
            head={[...text.subscriptionHead]}
            rows={items.map((row) => [
              <span key="t" className="font-semibold">{row.tenant}</span>,
              `${text.plans[row.plan]} · ${text.cycles[row.billingCycle]}`,
              formatAmount(row.price, row.currency),
              formatDay(`${row.currentPeriodEnd}T12:00:00`),
              <Badge key="s">{text.subscriptionStatuses[row.status]}</Badge>,
              <div key="a" className="flex flex-wrap gap-2">
                <button type="button" onClick={() => s.setPaying(row)} aria-label={`${text.addPayment}: ${row.tenant}`} className={BTN_MAIN}>{text.addPayment}</button>
                {s.cancelling?.id === row.id ? (
                  <div role="alertdialog" aria-label={confirmation.question} className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold">{confirmation.question}</span>
                    <button type="button" disabled={s.busy} onClick={() => void s.toggle(row)} className={BTN_MAIN}>{confirmation.yes}</button>
                    <button type="button" disabled={s.busy} onClick={() => s.setCancelling(null)} className={BTN_LINE}>{confirmation.no}</button>
                  </div>
                ) : <button type="button" disabled={s.busy} onClick={() => row.status === 'cancelled' ? void s.toggle(row) : s.setCancelling(row)} aria-label={`${row.status === 'cancelled' ? text.reactivate : text.cancel}: ${row.tenant}`} className={BTN_LINE}>
                  {row.status === 'cancelled' ? text.reactivate : text.cancel}
                </button>}
              </div>,
            ])}
          />
        )}
        <Pager page={s.page} pages={s.pages} onPage={s.setPage} />
      </AdminCard>
      {s.paying && <LiveRegisterPayment key={s.paying.id} subscription={s.paying} onSaved={s.paid} onClose={() => s.setPaying(null)} />}
      <AdminCard title={text.newTitle} lead={text.newLead}>
        <LiveNewSubscription onCreated={s.reload} />
      </AdminCard>
    </div>
  )
}
