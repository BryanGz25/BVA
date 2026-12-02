import AdminCard from './AdminCard'
import { BTN_LINE, BTN_MAIN, Feedback, InputField, SelectField } from './LiveUi'
import { useAdminNewTenant } from '../../hooks/useAdminNewTenant'
import type { ApiTenant } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'

const { form: text, industries } = adminLive

/** Alta real de una empresa, con su dueño opcional. */
export default function LiveNewCompany({ onCreated, onClose }: { onCreated: (tenant: ApiTenant) => void; onClose: () => void }) {
  const f = useAdminNewTenant(onCreated)
  const { values: v, errors } = f
  return (
    <AdminCard title={text.title} lead={text.lead}>
      <form noValidate onSubmit={(e) => void f.submit(e)} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField label={text.name} value={v.name} error={errors.name} onChange={(x) => f.set('name', x)} />
          <InputField label={text.slug} value={v.slug} error={errors.slug} onChange={(x) => f.set('slug', x)} />
          <SelectField label={text.industry} value={v.industry} onChange={(x) => f.set('industry', x)}>
            {Object.entries(industries).map(([id, label]) => (
              <option key={id} value={id}>{label}</option>
            ))}
          </SelectField>
          <InputField label={text.color} value={v.color} error={errors.color} onChange={(x) => f.set('color', x)} />
        </div>
        <fieldset className="grid gap-3 sm:grid-cols-3">
          <legend className="mb-2 text-sm font-semibold">{text.ownerTitle}</legend>
          <InputField label={text.ownerName} value={v.ownerName} onChange={(x) => f.set('ownerName', x)} />
          <InputField label={text.ownerEmail} type="email" value={v.ownerEmail} onChange={(x) => f.set('ownerEmail', x)} />
          <InputField label={text.ownerPassword} type="password" value={v.ownerPassword} onChange={(x) => f.set('ownerPassword', x)} />
        </fieldset>
        {errors.owner && <p role="alert" className="text-sm text-error">{errors.owner}</p>}
        <Feedback state={f.state} />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={BTN_LINE}>{text.cancel}</button>
          <button type="submit" disabled={f.busy} className={BTN_MAIN}>{f.busy ? text.creating : text.create}</button>
        </div>
      </form>
    </AdminCard>
  )
}
