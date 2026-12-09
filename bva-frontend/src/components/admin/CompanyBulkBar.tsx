import { BTN_LINE, BTN_MAIN, Feedback, INPUT, SelectField } from './LiveUi'
import type { CompanyBulk } from '../../hooks/useCompanyBulk'
import type { ApiTenantStatus } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'

const text = adminLive.companies.bulk

/** Barra de acciones en lote: aparece cuando hay empresas elegidas (y para mostrar el resultado). */
export default function CompanyBulkBar({ bulk, onMail }: { bulk: CompanyBulk; onMail: () => void }) {
  const count = bulk.selected.length
  if (count === 0) return bulk.state.message ? <div className="mb-4"><Feedback state={bulk.state} /></div> : null
  return (
    <div role="region" aria-label={text.selected(count)} className="mb-4 grid gap-3 rounded-xl border border-blue/40 bg-blue/5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 text-sm font-semibold">{text.selected(count)}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onMail} className={BTN_LINE}>{text.mail}</button>
          <button type="button" onClick={bulk.clear} className={BTN_LINE}>{text.clear}</button>
        </div>
      </div>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void bulk.apply()
        }}
        className="flex flex-wrap items-end gap-3"
      >
        <SelectField label={text.status} value={bulk.status} onChange={(v) => bulk.setStatus(v as ApiTenantStatus | '')}>
          <option value="">{text.choose}</option>
          {Object.entries(adminLive.tenantStatus).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </SelectField>
        <label className="flex min-w-56 flex-1 flex-col gap-1 text-xs font-semibold">
          {text.reason}
          <input value={bulk.reason} maxLength={300} onChange={(e) => bulk.setReason(e.target.value)} className={INPUT} />
        </label>
        <button type="submit" disabled={bulk.busy || !bulk.status} className={`${BTN_MAIN} min-h-10`}>{text.apply}</button>
      </form>
      <Feedback state={bulk.state} />
    </div>
  )
}
