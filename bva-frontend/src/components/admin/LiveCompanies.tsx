import AdminCard, { Badge, Table } from './AdminCard'
import LiveCompanyDetail from './LiveCompanyDetail'
import LiveNewCompany from './LiveNewCompany'
import PanelState from '../panel/PanelState'
import ExportButton from './ExportButton'
import CompanyFilters from './CompanyFilters'
import CompanyBulkBar from './CompanyBulkBar'
import OurCompanyCard from './OurCompanyCard'
import { initials } from '../../utils/blankPreview'
import { mailFilterFor, useCompanyBulk } from '../../hooks/useCompanyBulk'
import { BTN_LINE, BTN_MAIN, Pager, formatDay } from './LiveUi'
import { useAdminTenants } from '../../hooks/useAdminTenants'
import { useAdminRoute } from '../../hooks/useAdminRoute'
import type { Id } from '../../services/adminTenantService'
import { tenantBillingView } from '../../utils/tenantBilling'
import { adminLive } from '../../content/es'

const { companies: text, tenantStatus, industries } = adminLive
/** /admin/empresas/nueva abre el alta. */
const NEW = 'nueva'

/** Empresas del servidor: lista con búsqueda, filtros y acciones en lote; abre el detalle o el alta. */
export default function LiveCompanies() {
  const route = useAdminRoute()
  const t = useAdminTenants(route.filter)
  const bulk = useCompanyBulk(t.reload)
  const back = () => route.openItem('tenants')
  const setSelected = (id: Id) => route.openItem('tenants', id)

  if (route.id === NEW) {
    return <LiveNewCompany onClose={back} onCreated={(tenant) => route.openItem('tenants', tenant.id, adminLive.form.created(tenant.name))} />
  }
  if (route.id) return <LiveCompanyDetail key={route.id} id={route.id} notice={route.notice} onBack={back} />
  const items = t.data?.items ?? []
  const pageIds = items.map((c) => c.id)
  const allChecked = items.length > 0 && pageIds.every(bulk.isSelected)
  return (
    <AdminCard title={text.title} lead={text.lead} actions={<><ExportButton kind="empresas" /><ExportButton kind="usuarios" label={adminLive.export.users} /></>}>
      <OurCompanyCard company={t.data?.platform} onOpen={() => t.data?.platform && setSelected(t.data.platform.id)} />
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <CompanyFilters list={t} />
        <button type="button" onClick={() => route.openItem('tenants', NEW)} className={BTN_MAIN}>+ {text.add}</button>
      </div>
      <CompanyBulkBar bulk={bulk} onMail={() => route.open('mail', mailFilterFor(bulk.selected))} />
      <PanelState loading={t.loading} error={t.error} empty={!t.loading && !t.error && items.length === 0} emptyText={text.empty} onRetry={t.reload} />
      {!t.loading && !t.error && items.length > 0 && (
        <>
          <label className="mb-2 flex w-fit cursor-pointer items-center gap-2 text-xs font-semibold">
            <input type="checkbox" checked={allChecked} onChange={() => bulk.togglePage(pageIds)} className="size-4 accent-blue" />
            {text.bulk.selectAll}
          </label>
          <Table paginate={false}
            head={['', ...text.head]}
            rows={items.map((c) => {
              const billing = tenantBillingView(c)
              return [
              <input key="c" type="checkbox" checked={bulk.isSelected(c.id)} onChange={() => bulk.toggle(c.id)} aria-label={text.bulk.select(c.name)} className="size-4 cursor-pointer accent-blue" />,
              <div key="n" className="flex min-w-44 items-center gap-3">
                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-lg text-xs font-bold text-white" style={{ background: c.primaryColor }}>
                  {initials(c.name)}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="font-semibold">{c.name}</span>
                  <span className="text-xs text-dim">{c.slug}</span>
                </span>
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
