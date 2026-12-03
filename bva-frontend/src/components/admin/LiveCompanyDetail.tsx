import AdminCard, { Badge } from './AdminCard'
import LiveCompanyData from './LiveCompanyData'
import LiveCompanyUsers from './LiveCompanyUsers'
import LiveLicenses from './LiveLicenses'
import LiveSitePreview from './LiveSitePreview'
import PanelState from '../panel/PanelState'
import { BTN_LINE, Feedback, SelectField, formatDay } from './LiveUi'
import { useAdminTenant } from '../../hooks/useAdminTenants'
import type { ApiTenantStatus, Id } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'

const { detail: text, tenantStatus } = adminLive

/** Detalle real de una empresa: estado, datos, módulos y licencias de agentes. */
export default function LiveCompanyDetail({ id, notice, onBack }: { id: Id; notice: string; onBack: () => void }) {
  const t = useAdminTenant(id)
  const data = t.detail.data
  return (
    <div className="grid gap-6">
      <button type="button" onClick={onBack} className="w-fit cursor-pointer text-sm font-semibold text-dim hover:text-fg">
        ← {text.back}
      </button>
      {notice && <p role="status" className="rounded-md bg-success px-4 py-2 text-sm font-semibold text-white">{notice}</p>}
      {!data ? (
        <AdminCard title={adminLive.companies.title}>
          <PanelState loading={t.detail.loading} error={t.detail.error} empty={false} emptyText="" onRetry={t.detail.reload} />
        </AdminCard>
      ) : (
        <>
          <AdminCard title={data.tenant.name} lead={`${data.tenant.slug} · ${text.since(formatDay(data.tenant.createdAt))}`}>
            <div className="flex flex-wrap items-end gap-3">
              <Badge>{tenantStatus[data.tenant.status]}</Badge>
              <SelectField label={text.status} value={data.tenant.status} disabled={t.busy} onChange={(s) => void t.setStatus(s as ApiTenantStatus)}>
                {Object.entries(tenantStatus).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </SelectField>
            </div>
            <p className="mt-2 text-xs text-dim">{text.statusHelp}</p>
            <div className="mt-3"><Feedback state={t.state} /></div>
          </AdminCard>
          <AdminCard title={text.edit}>
            <LiveCompanyData key={`${data.tenant.name}|${data.tenant.industry}|${data.tenant.primaryColor}`} tenant={data.tenant} busy={t.busy} onSave={t.saveData} />
          </AdminCard>
          <AdminCard title={text.modules} lead={text.modulesLead}>
            <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
              {(t.catalog.data?.modules ?? []).map((m) => {
                const on = data.modules.includes(m.key)
                return (
                  <li key={m.key}>
                    <label className={`${BTN_LINE} flex w-full items-center gap-3 py-2 text-left text-sm`}>
                      <input type="checkbox" checked={on} disabled={t.busy} onChange={() => void t.toggleModule(m.key, !on)} className="size-4 accent-blue" />
                      {m.label}
                    </label>
                  </li>
                )
              })}
            </ul>
          </AdminCard>
          <AdminCard title={text.site.title}>
            <LiveSitePreview tenant={data.tenant} modules={data.modules} />
          </AdminCard>
          <LiveLicenses tenantId={id} modules={data.modules} />
          <LiveCompanyUsers key={String(id)} tenantId={id} />
        </>
      )}
    </div>
  )
}
