import { BTN_MAIN, InputField, SelectField } from './LiveUi'
import type { useAdminCampaigns } from '../../hooks/useAdminCrm'
import { adminLive } from '../../content/es'

const { campaigns: text } = adminLive

/** Formulario de una promoción nueva (nace como borrador). */
export default function LiveNewCampaign({ campaigns }: { campaigns: ReturnType<typeof useAdminCampaigns> }) {
  const { form, change, create, busy } = campaigns
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void create()
      }}
      className="grid items-end gap-3 sm:grid-cols-3"
    >
      <SelectField label={text.kind} value={form.kind} onChange={(v) => change('kind', v)}>
        {Object.entries(text.kinds).map(([id, label]) => (
          <option key={id} value={id}>{label}</option>
        ))}
      </SelectField>
      <InputField label={text.fields.title} value={form.title} onChange={(v) => change('title', v)} />
      <InputField label={text.fields.discount} type="number" value={form.discount} onChange={(v) => change('discount', v)} />
      <InputField label={text.fields.starts} type="date" value={form.starts} onChange={(v) => change('starts', v)} />
      <InputField label={text.fields.ends} type="date" value={form.ends} onChange={(v) => change('ends', v)} />
      <SelectField label={text.fields.tenant} value={form.tenantId} onChange={(v) => change('tenantId', v)}>
        <option value="">{text.everyone}</option>
        {campaigns.tenants.map((t) => <option key={t.id} value={String(t.id)}>{t.name}</option>)}
      </SelectField>
      <button type="submit" disabled={busy} className={`${BTN_MAIN} min-h-10 sm:col-start-3`}>{text.create}</button>
    </form>
  )
}
