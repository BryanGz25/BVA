import { useState } from 'react'
import AdminCard, { Badge, Table } from './AdminCard'
import LiveCompanyDetail from './LiveCompanyDetail'
import LiveNewCompany from './LiveNewCompany'
import PanelState from '../panel/PanelState'
import { BTN_LINE, BTN_MAIN, INPUT, Pager } from './LiveUi'
import { useAdminTenants } from '../../hooks/useAdminTenants'
import type { Id } from '../../services/adminTenantService'
import { tenantBillingView } from '../../utils/tenantBilling'
import { adminLive } from '../../content/es'

const { companies: text, tenantStatus, industries } = adminLive

/** Empresas del servidor: lista con búsqueda y filtro; abre el detalle o el alta. */
export default function LiveCompanies() {
  const t = useAdminTenants()
  const [selected, setSelected] = useState<Id | null>(null)
  const [adding, setAdding] = useState(false)
  const [notice, setNotice] = useState('')
  const back = () => {
    setSelected(null)
    t.reload()
  }

  if (selected !== null) return <LiveCompanyDetail id={selected} notice={notice} onBack={back} />
  if (adding) {
    return (
      <LiveNewCompany
        onClose={() => setAdding(false)}
        onCreated={(tenant) => {
          setNotice(adminLive.form.created(tenant.name))
          setAdding(false)
          setSelected(tenant.id)
        }}
      />
    )
  }
  const items = t.data?.items ?? []
  return (
    <AdminCard title={text.title} lead={text.lead}>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input type="search" aria-label={text.search} placeholder={text.search} value={t.q} onChange={(e) => t.search(e.target.value)} className={`${INPUT} w-64`} />
        <select aria-label={text.filter} value={t.status} onChange={(e) => t.filter(e.target.value)} className={INPUT}>
          <option value="">{text.all}</option>
          {Object.entries(tenantStatus).map(([id, label]) => (
            <option key={id} value={id}>{label}</option>
          ))}
        </select>
        <button type="button" onClick={() => { setNotice(''); setAdding(true) }} className={`${BTN_MAIN} ml-auto`}>+ {text.add}</button>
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
              <button key="v" type="button" onClick={() => { setNotice(''); setSelected(c.id) }} aria-label={`${text.view} ${c.name}`} className={BTN_LINE}>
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
