import { BTN_LINE, INPUT } from './LiveUi'
import type { TenantFilterKey, useAdminTenants } from '../../hooks/useAdminTenants'
import { adminLive } from '../../content/es'

const { companies: text, tenantStatus, industries, billing } = adminLive
const f = text.filters

type Option = [value: string, label: string]
const SELECTS: { key: TenantFilterKey; label: string; options: Option[] }[] = [
  { key: 'status', label: text.filter, options: [['', text.all], ...Object.entries(tenantStatus)] },
  { key: 'industry', label: f.industry, options: [['', f.any], ...Object.entries(industries)] },
  { key: 'plan', label: f.plan, options: [['', f.any], ...Object.entries(billing.plans), ['none', f.noPlan]] },
  { key: 'billing', label: f.billing, options: [['', f.any], ...Object.entries(f.billingOptions)] },
  { key: 'sort', label: f.sort, options: Object.entries(f.sorts).map(([id, label]): Option => [id === 'recent' ? '' : id, label]) },
]

/** Búsqueda, filtros y orden de la lista de empresas. */
export default function CompanyFilters({ list: t }: { list: ReturnType<typeof useAdminTenants> }) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <input type="search" aria-label={text.search} placeholder={text.search} value={t.q} onChange={(e) => t.search(e.target.value)} className={`${INPUT} w-64`} />
      {SELECTS.map((s) => (
        <label key={s.key} className="flex flex-col gap-1 text-xs font-semibold text-dim">
          {s.label}
          <select value={t.filters[s.key]} onChange={(e) => t.setFilter(s.key, e.target.value)} className={INPUT}>
            {s.options.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
      ))}
      {t.active && (
        <button type="button" onClick={t.clear} className={BTN_LINE}>{f.clear}</button>
      )}
    </div>
  )
}
