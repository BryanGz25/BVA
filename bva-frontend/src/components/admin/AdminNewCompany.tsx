import AdminCard from './AdminCard'
import TextInput from '../ui/TextInput'
import { MODULE_KEYS } from '../../config/adminDemo'
import { admin, modularPlan, pricing } from '../../content/es'
import { useNewCompanyForm } from '../../hooks/useNewCompanyForm'
import { formatColones } from '../../utils/pricing'
import type { AdminPanelApi } from '../../hooks/useAdminPanel'

const { newCompany: text } = admin
const CHIP =
  'min-h-10 cursor-pointer rounded-md border px-3 text-sm font-semibold transition-colors'
const chip = (on: boolean) =>
  `${CHIP} ${on ? 'border-blue bg-blue text-white' : 'border-line hover:border-ink'}`

/** Alta de una empresa: datos, tipo de página, plan o módulos y forma de pago, con su mensualidad. */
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
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">{text.kind}</legend>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={values.kind === 'blanca'}
              onClick={() => set('kind', 'blanca')}
              className={chip(values.kind === 'blanca')}
            >
              {admin.companies.kinds.blanca}
            </button>
            <button
              type="button"
              aria-pressed={values.kind === 'modular'}
              onClick={() => set('kind', 'modular')}
              className={chip(values.kind === 'modular')}
            >
              {admin.companies.kinds.modular}
            </button>
          </div>
        </fieldset>
        {values.kind === 'blanca' ? (
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">{text.plan}</legend>
            <div className="flex flex-wrap gap-2">
              {pricing.blankPlans.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={values.plan === p.id}
                  onClick={() => set('plan', p.id)}
                  className={chip(values.plan === p.id)}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </fieldset>
        ) : (
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">{text.modules}</legend>
            <div className="flex flex-wrap gap-2">
              {MODULE_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={values.modules.includes(key)}
                  onClick={() => toggleModule(key)}
                  className={chip(values.modules.includes(key))}
                >
                  {modularPlan.modules.find((m) => m.id === key)?.name ?? key}
                </button>
              ))}
            </div>
            {errors.modules && (
              <p role="alert" className="mt-2 text-sm text-error">
                {errors.modules}
              </p>
            )}
          </fieldset>
        )}
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">{text.billing}</legend>
          <div className="flex flex-wrap gap-2">
            {(['mensual', 'anual'] as const).map((b) => (
              <button
                key={b}
                type="button"
                aria-pressed={values.billing === b}
                onClick={() => set('billing', b)}
                className={chip(values.billing === b)}
              >
                {pricing.billing[b]}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-md bg-mist p-4">
          <p className="text-sm text-muted">
            {text.price}:{' '}
            <span className="font-display text-xl font-semibold text-ink">
              {formatColones(quote.perMonth)}
            </span>{' '}
            {pricing.perMonth}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className={`${CHIP} border-line hover:border-ink`}
            >
              {text.cancel}
            </button>
            <button
              type="submit"
              className={`${CHIP} border-blue bg-blue text-white hover:bg-blue-strong`}
            >
              {text.create}
            </button>
          </div>
        </div>
      </form>
    </AdminCard>
  )
}
