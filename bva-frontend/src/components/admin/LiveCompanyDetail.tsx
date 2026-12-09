import { useState } from 'react'
import AdminCard, { Badge, FilterChips } from './AdminCard'
import LiveCompanyBilling from './LiveCompanyBilling'
import LiveCompanyGeneral from './LiveCompanyGeneral'
import LiveCompanySummary from './LiveCompanySummary'
import LiveCompanyUsers from './LiveCompanyUsers'
import LiveLicenses from './LiveLicenses'
import LivePlatformNotes from './LivePlatformNotes'
import LiveSitePreview from './LiveSitePreview'
import PanelState from '../panel/PanelState'
import { Feedback, INPUT, SelectField, formatDay } from './LiveUi'
import { useAdminTenant } from '../../hooks/useAdminTenants'
import type { ApiTenantStatus, Id } from '../../services/adminTenantService'
import { tenantBillingView } from '../../utils/tenantBilling'
import { adminLive } from '../../content/es'

const { detail: text, tenantStatus, companies } = adminLive

type Tab = keyof typeof text.tabs
const TABS = (Object.keys(text.tabs) as Tab[]).map((id) => ({ id, label: text.tabs[id] }))

/** Ficha de una empresa: estado y cobro arriba; datos, cobros, agentes, usuarios y seguimiento. */
export default function LiveCompanyDetail({ id, notice, onBack }: { id: Id; notice: string; onBack: () => void }) {
  const t = useAdminTenant(id)
  const [tab, setTab] = useState<Tab>('summary')
  const [reason, setReason] = useState('')
  const data = t.detail.data
  const tenantId = String(id)
  const billing = data && tenantBillingView(data.tenant)
  // Al volver a «General» se relee la cabecera: un pago pudo cambiar el vencimiento.
  const choose = (next: Tab) => {
    setTab(next)
    if (next === 'summary') t.detail.reload()
  }
  return (
    <div className="grid gap-6">
      <button type="button" onClick={onBack} className="w-fit cursor-pointer text-sm font-semibold text-dim hover:text-fg">
        ← {text.back}
      </button>
      {notice && <p role="status" className="rounded-md bg-success px-4 py-2 text-sm font-semibold text-white">{notice}</p>}
      {!data || !billing ? (
        <AdminCard title={companies.title}>
          <PanelState loading={t.detail.loading} error={t.detail.error} empty={false} emptyText="" onRetry={t.detail.reload} />
        </AdminCard>
      ) : (
        <>
          <AdminCard title={data.tenant.name} lead={`${data.tenant.slug} · ${text.since(formatDay(data.tenant.createdAt))}`}>
            <div className="flex flex-wrap items-end gap-3">
              <Badge>{tenantStatus[data.tenant.status]}</Badge>
              <Badge>{billing.state}</Badge>
              {data.tenant.subscription && <span className="text-sm text-dim">{billing.plan} · {billing.due}</span>}
              <SelectField label={text.status} value={data.tenant.status} disabled={t.busy} onChange={(s) => void t.setStatus(s as ApiTenantStatus, reason)}>
                {Object.entries(tenantStatus).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </SelectField>
              <label className="flex min-w-56 flex-1 flex-col gap-1 text-xs font-semibold">
                {text.reason}
                <input value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} className={INPUT} />
              </label>
            </div>
            {data.tenant.statusReason && <p className="mt-2 text-sm">{text.reasonShown(data.tenant.statusReason)}</p>}
            <p className="mt-2 text-xs text-dim">{text.statusHelp}</p>
            <div className="mt-3"><Feedback state={t.state} /></div>
          </AdminCard>
          <FilterChips options={TABS} value={tab} onChange={choose} label={text.sections} />
          {tab === 'summary' && <LiveCompanySummary tenantId={id} />}
          {tab === 'general' && <LiveCompanyGeneral tenant={data.tenant} modules={data.modules} api={t} />}
          {tab === 'site' && (
            <AdminCard title={text.site.title}>
              <LiveSitePreview tenant={data.tenant} modules={data.modules} />
            </AdminCard>
          )}
          {tab === 'billing' && <LiveCompanyBilling tenantId={tenantId} />}
          {tab === 'agents' && <LiveLicenses tenantId={id} modules={data.modules} />}
          {tab === 'users' && <LiveCompanyUsers key={tenantId} tenantId={id} />}
          {tab === 'notes' && <LivePlatformNotes tenantId={tenantId} />}
        </>
      )}
    </div>
  )
}
