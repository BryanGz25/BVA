import { useState } from 'react'
import { BTN_MAIN, InputField } from './LiveUi'
import type { ApiTenant, TenantLegal } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'

const { legal: text, save, saving } = adminLive.detail
const FIELDS = ['legalName', 'legalId', 'phone', 'billingEmail', 'address'] as const satisfies readonly (keyof TenantLegal)[]

const initial = (tenant: ApiTenant) => Object.fromEntries(FIELDS.map((key) => [key, tenant[key] ?? ''])) as Record<keyof TenantLegal, string>

/** Razón social, cédula, teléfono, correo de facturación y dirección. Vacío se guarda como "sin dato". */
export default function LiveCompanyLegal({ tenant, busy, onSave }: { tenant: ApiTenant; busy: boolean; onSave: (changes: TenantLegal) => void }) {
  const [values, setValues] = useState(() => initial(tenant))
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        onSave(Object.fromEntries(FIELDS.map((key) => [key, values[key].trim() || null])) as TenantLegal)
      }}
      className="grid items-end gap-3 sm:grid-cols-2"
    >
      {FIELDS.map((key) => (
        <InputField
          key={key}
          label={text[key]}
          type={key === 'billingEmail' ? 'email' : key === 'phone' ? 'tel' : 'text'}
          value={values[key]}
          onChange={(value) => setValues((current) => ({ ...current, [key]: value }))}
        />
      ))}
      <button type="submit" disabled={busy} className={`${BTN_MAIN} min-h-10 sm:w-fit`}>{busy ? saving : save}</button>
    </form>
  )
}
