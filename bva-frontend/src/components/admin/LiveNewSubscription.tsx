import { BTN_MAIN, Feedback, InputField, SelectField } from './LiveUi'
import { useNewSubscription } from '../../hooks/useAdminBilling'
import { adminLive } from '../../content/es'

const { billing: text } = adminLive

const options = (labels: Record<string, string>) => Object.entries(labels).map(([id, label]) => <option key={id} value={id}>{label}</option>)

/** Formulario de una suscripción nueva (una sin cancelar por empresa). */
export default function LiveNewSubscription({ onCreated, tenantId }: { onCreated: () => void; tenantId?: string }) {
  const { tenants, form, change, create, state, busy } = useNewSubscription(onCreated, tenantId)
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void create()
      }}
      className="grid items-end gap-3 sm:grid-cols-3"
    >
      {!tenantId && (
        <SelectField label={text.company} value={form.tenantId} onChange={(v) => change('tenantId', v)}>
          <option value="">{text.choose}</option>
          {tenants.map((t) => <option key={t.id} value={String(t.id)}>{t.name}</option>)}
        </SelectField>
      )}
      <SelectField label={text.plan} value={form.plan} onChange={(v) => change('plan', v)}>{options(text.plans)}</SelectField>
      <SelectField label={text.cycle} value={form.billingCycle} onChange={(v) => change('billingCycle', v)}>{options(text.cycles)}</SelectField>
      <SelectField label={text.status} value={form.status} onChange={(v) => change('status', v)}>{options(text.subscriptionStatuses)}</SelectField>
      <InputField label={text.price} type="number" value={form.price} onChange={(v) => change('price', v)} />
      <InputField label={text.start} type="date" value={form.start} onChange={(v) => change('start', v)} />
      <InputField label={text.end} type="date" value={form.end} onChange={(v) => change('end', v)} />
      <button type="submit" disabled={busy} className={`${BTN_MAIN} min-h-10 sm:col-start-3`}>{text.create}</button>
      <div className="sm:col-span-3"><Feedback state={state} /></div>
    </form>
  )
}
