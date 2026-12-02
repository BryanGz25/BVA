import { useState } from 'react'
import { BTN_MAIN, InputField, SelectField } from './LiveUi'
import type { ApiIndustry, ApiTenant } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'

const { form, detail: text, industries } = adminLive

/** Edición de nombre, rubro y color de una empresa. El servidor valida antes de guardar. */
export default function LiveCompanyData({
  tenant,
  busy,
  onSave,
}: {
  tenant: ApiTenant
  busy: boolean
  onSave: (changes: Pick<ApiTenant, 'name' | 'industry' | 'primaryColor'>) => void
}) {
  const [name, setName] = useState(tenant.name)
  const [industry, setIndustry] = useState<string>(tenant.industry)
  const [color, setColor] = useState(tenant.primaryColor)
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        onSave({ name: name.trim(), industry: industry as ApiIndustry, primaryColor: color.trim() })
      }}
      className="grid items-end gap-3 sm:grid-cols-[1fr_12rem_10rem_auto]"
    >
      <InputField label={form.name} value={name} onChange={setName} />
      <SelectField label={form.industry} value={industry} onChange={setIndustry}>
        {Object.entries(industries).map(([id, label]) => (
          <option key={id} value={id}>{label}</option>
        ))}
      </SelectField>
      <InputField label={form.color} value={color} onChange={setColor} />
      <button type="submit" disabled={busy} className={`${BTN_MAIN} min-h-10`}>{busy ? text.saving : text.save}</button>
    </form>
  )
}
