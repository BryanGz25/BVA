import AdminCard from './AdminCard'
import LiveCompanyData from './LiveCompanyData'
import LiveCompanyLegal from './LiveCompanyLegal'
import { BTN_LINE } from './LiveUi'
import type { useAdminTenant } from '../../hooks/useAdminTenants'
import type { ApiTenant } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'

const { detail: text } = adminLive

type Props = { tenant: ApiTenant; modules: string[]; api: ReturnType<typeof useAdminTenant> }

/** Datos de la empresa y módulos encendidos. */
export default function LiveCompanyGeneral({ tenant, modules, api: t }: Props) {
  return (
    <div className="grid gap-6">
      <AdminCard title={text.edit}>
        <LiveCompanyData key={`${tenant.name}|${tenant.industry}|${tenant.primaryColor}`} tenant={tenant} busy={t.busy} onSave={t.saveData} />
      </AdminCard>
      <AdminCard title={text.legal.title} lead={text.legal.lead}>
        <LiveCompanyLegal key={`${tenant.legalName}|${tenant.legalId}|${tenant.phone}|${tenant.billingEmail}|${tenant.address}`} tenant={tenant} busy={t.busy} onSave={t.saveData} />
      </AdminCard>
      <AdminCard title={text.modules} lead={text.modulesLead}>
        <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
          {(t.catalog.data?.modules ?? []).map((m) => {
            const on = modules.includes(m.key)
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
    </div>
  )
}
