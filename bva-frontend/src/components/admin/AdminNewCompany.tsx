import AdminCard from './AdminCard'
import AdminChoiceGroup from './AdminChoiceGroup'
import TextInput from '../ui/TextInput'
import { MODULE_KEYS } from '../../config/adminDemo'
import { admin, modularPlan, pricing } from '../../content/es'
import { useNewCompanyForm } from '../../hooks/useNewCompanyForm'
import { formatColones } from '../../utils/pricing'
import type { AdminPanelApi } from '../../hooks/useAdminPanel'

const { newCompany: text } = admin
const CHIP =
  'min-h-10 cursor-pointer rounded-md border px-3 text-sm font-semibold transition-colors'
const KINDS = (['blanca', 'modular'] as const).map((id) => ({ id, label: admin.companies.kinds[id] }))
const BILLINGS = (['mensual', 'anual'] as const).map((id) => ({ id, label: pricing.billing[id] }))
const MODULES = MODULE_KEYS.map((id) => ({ id, label: modularPlan.modules.find((m) => m.id === id)?.name ?? id }))

/** Alta de una empresa (demostración): datos, tipo de página, plan o módulos y forma de pago. */
export default function AdminNewCompany({
  api,
  onClose,
}: {
  api: AdminPanelApi
  onClose: () => void
}) {
  const { values, errors, set, toggleModule, quote, submit } = useNewCompanyForm(
    api.tenants,
    (input) => {
      api.addCompany(input)
      onClose()
    },
  )
  return (
    <AdminCard title={text.title} lead={text.lead}>
      <form onSubmit={submit} noValidate className="grid gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            id="nc-name"
            name="name"
            label={text.name}
            value={values.name}
            error={errors.name}
            onChange={(e) => set('name', e.target.value)}
            required
          />
          <TextInput
            id="nc-email"
            name="email"
            type="email"
            label={text.email}
            value={values.email}
            error={errors.email}
            onChange={(e) => set('email', e.target.value)}
            required
          />
        </div>
        <label className="flex flex-col gap-2 text-sm font-semibold">
          {text.business}
          <select
            value={values.business}
            onChange={(e) => set('business', e.target.value)}
            className="min-h-12 rounded-sm border border-[#a1a1aa] bg-white px-3 font-normal"
          >
            {modularPlan.businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </select>
        </label>
        <AdminChoiceGroup legend={text.kind} options={KINDS} isOn={(id) => values.kind === id} onPick={(id) => set('kind', id)} />
        {values.kind === 'blanca' ? (
          <AdminChoiceGroup
            legend={text.plan}
            options={pricing.blankPlans.map((p) => ({ id: p.id, label: p.name }))}
            isOn={(id) => values.plan === id}
            onPick={(id) => set('plan', id)}
          />
        ) : (
          <AdminChoiceGroup legend={text.modules} options={MODULES} isOn={(id) => values.modules.includes(id)} onPick={toggleModule} error={errors.modules} />
        )}
        <AdminChoiceGroup legend={text.billing} options={BILLINGS} isOn={(id) => values.billing === id} onPick={(id) => set('billing', id)} />
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-md bg-mist p-4">
          <p className="text-sm text-muted">
            {text.price}:{' '}
            <span className="font-display text-xl font-semibold text-ink">
              {formatColones(quote.perMonth)}
            </span>{' '}
            {pricing.perMonth}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className={`${CHIP} border-line hover:border-ink`}>
              {text.cancel}
            </button>
            <button type="submit" className={`${CHIP} border-blue bg-blue text-white hover:bg-blue-strong`}>
              {text.create}
            </button>
          </div>
        </div>
      </form>
    </AdminCard>
  )
}
