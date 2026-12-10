import AdminCard from './AdminCard'
import { BTN_LINE, BTN_MAIN, Feedback, InputField, SelectField } from './LiveUi'
import { useRegisterPayment } from '../../hooks/useAdminBilling'
import type { ApiSubscription } from '../../services/adminBillingService'
import { adminLive } from '../../content/es'

const { billing: text } = adminLive

const options = (labels: Record<string, string>) => Object.entries(labels).map(([id, label]) => <option key={id} value={id}>{label}</option>)

type Props = { subscription: ApiSubscription; onSaved: () => void; onClose: () => void }

/** Registro manual de un pago; si se marca, adelanta el periodo. */
export default function LiveRegisterPayment({ subscription, onSaved, onClose }: Props) {
  const { form, change, save, state, busy } = useRegisterPayment(subscription, onSaved)
  return (
    <AdminCard title={text.paymentTitle(subscription.tenant ?? '')} lead={text.paymentLead}>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
        className="grid items-end gap-3 sm:grid-cols-3"
      >
        <InputField label={text.amount(subscription.currency)} type="number" value={form.amount} onChange={(v) => change('amount', v)} />
        <SelectField label={text.method} value={form.method} onChange={(v) => change('method', v)}>{options(text.acceptedMethods)}</SelectField>
        <SelectField label={text.status} value={form.status} onChange={(v) => change('status', v)}>{options(text.paymentStatuses)}</SelectField>
        <InputField label={text.date} type="date" value={form.paidOn} onChange={(v) => change('paidOn', v)} />
        <InputField label={text.reference} value={form.reference} onChange={(v) => change('reference', v)} />
        {form.status === 'paid' && (
          <label className="flex min-h-10 items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={form.renew} onChange={(e) => change('renew', e.target.checked)} />
            {text.renew}
          </label>
        )}
        <div className="flex gap-2 sm:col-span-3">
          <button type="submit" disabled={busy} className={`${BTN_MAIN} min-h-10`}>{text.savePayment}</button>
          <button type="button" onClick={onClose} className={`${BTN_LINE} min-h-10`}>{text.close}</button>
        </div>
        <div className="sm:col-span-3"><Feedback state={state} /></div>
      </form>
    </AdminCard>
  )
}
