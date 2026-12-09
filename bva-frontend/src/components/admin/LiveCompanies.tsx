import AdminCard, { Badge, Table } from './AdminCard'
import LiveCompanyDetail from './LiveCompanyDetail'
import LiveNewCompany from './LiveNewCompany'
import PanelState from '../panel/PanelState'
import ExportButton from './ExportButton'
import CompanyFilters from './CompanyFilters'
import { BTN_LINE, BTN_MAIN, Pager, formatDay } from './LiveUi'
import { useAdminTenants } from '../../hooks/useAdminTenants'
import { useAdminRoute } from '../../hooks/useAdminRoute'
import type { Id } from '../../services/adminTenantService'
import { tenantBillingView } from '../../utils/tenantBilling'
import { adminLive } from '../../content/es'

const { companies: text, tenantStatus, industries } = adminLive
/** /admin/empresas/nueva abre el alta. */
const NEW = 'nueva'

/** Empresas del servidor: lista con búsqueda y filtro; abre el detalle o el alta. */
export default function LiveCompanies() {
  const route = useAdminRoute()
  const t = useAdminTenants(route.filter)
  const back = () => route.openItem('tenants')
  const setSelected = (id: Id) => route.openItem('tenants', id)

  if (route.id === NEW) {
    return <LiveNewCompany onClose={back} onCreated={(tenant) => route.openItem('tenants', tenant.id, adminLive.form.created(tenant.name))} />
  }
  if (route.id) return <LiveCompanyDetail key={route.id} id={route.id} notice={route.notice} onBack={back} />
  const items = t.data?.items ?? []
  return (
    <AdminCard title={text.title} lead={text.lead} actions={<><ExportButton kind="empresas" /><ExportButton kind="usuarios" label={adminLive.export.users} /></>}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <CompanyFilters list={t} />
        <button type="button" onClick={() => route.openItem('tenants', NEW)} className={BTN_MAIN}>+ {text.add}</button>
      </div>
      <PanelState loading={t.loading} error={t.error} empty={!t.loading && !t.error && items.length === 0} emptyText={text.empty} onRetry={t.reload} />
      {!t.loading && !t.error && items.length > 0 && (
        <>
          <Table paginate={false}
            head={[...text.head]}
            rows={items.map((c) => {
              const billing = tenantBillingView(c)
              return [
              <div key="n" className="flex flex-col">
                <span className="font-semibold">{c.name}</span>
                <span className="text-xs text-dim">{c.slug}</span>
              </div>,
              industries[c.industry],
              <Badge key="s">{tenantStatus[c.status]}</Badge>,
              billing.plan,
              billing.due,
              <Badge key="p">{billing.state}</Badge>,
              c.usage ? (
                <div key="u" className="flex flex-col text-xs">
                  <span>{text.usage(c.usage.users, c.usage.visits30, c.usage.aiRuns30)}</span>
                  <span className="text-dim">{c.usage.lastLoginAt ? text.lastLogin(formatDay(c.usage.lastLoginAt)) : text.neverLogged}</span>
                </div>
              ) : '—',
              <button key="v" type="button" onClick={() => setSelected(c.id)} aria-label={`${text.view} ${c.name}`} className={BTN_LINE}>
                {text.view}
              </button>,
              ]
            })}
          />
          <p className="mt-3 text-xs text-dim">{text.count(t.data?.total ?? 0)}</p>
          <Pager page={t.page} pages={t.pages} onPage={t.setPage} />
        </>
      )}
    </AdminCard>
  )
}
