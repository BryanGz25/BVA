import AdminCard, { Badge } from './AdminCard'
import LiveRequestDetail from './LiveRequestDetail'
import PanelState from '../panel/PanelState'
import ExportButton from './ExportButton'
import { BTN_LINE, Pager, SelectField, formatMoment } from './LiveUi'
import { useAdminRequests } from '../../hooks/useAdminCrm'
import { adminLive } from '../../content/es'

const { requests: text } = adminLive

/** Bandeja de solicitudes hechas a BVA: filtro por estado y gestión (estado y notas) de cada una. */
export default function LiveRequests({ initial }: { initial?: string }) {
  const r = useAdminRequests(initial)
  const items = r.data?.items ?? []
  return (
    <AdminCard title={text.title} lead={text.lead} actions={<ExportButton kind="solicitudes" />}>
      <div className="mb-4 flex">
        <SelectField label={text.filter} value={r.status} onChange={r.filter}>
          <option value="">{text.all}</option>
          {Object.entries(text.statuses).map(([id, label]) => (
            <option key={id} value={id}>{label}</option>
          ))}
        </SelectField>
      </div>
      <PanelState loading={r.loading && !r.data} error={r.error} empty={!r.loading && !r.error && items.length === 0} emptyText={text.empty} onRetry={r.reload} />
      {!r.error && items.length > 0 && (
        <ul className="m-0 grid list-none gap-3 p-0">
          {items.map((item) => {
            const open = r.open === item.id
            return (
              <li key={item.id} className="grid gap-2 rounded-md border border-edge p-4 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <span className="flex min-w-0 flex-col">
                    <span className="font-semibold">{item.name}</span>
                    <span className="break-all text-dim">{item.email}{item.phone ? ` · ${item.phone}` : ''}</span>
                    <span className="text-xs text-dim">
                      {formatMoment(item.createdAt)} · {text.types[item.type]} · {item.tenantId ? (item.tenantName ?? text.tenant(String(item.tenantId))) : text.bva}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <Badge>{text.statuses[item.status]}</Badge>
                    <button type="button" aria-expanded={open} aria-label={`${open ? text.close : text.open} ${item.name}`} onClick={() => r.setOpen(open ? null : item.id)} className={BTN_LINE}>
                      {open ? text.close : text.open}
                    </button>
                  </span>
                </div>
                {item.message && <p className="wrap-break-word">{item.message}</p>}
                {open && <LiveRequestDetail id={item.id} onChanged={r.reload} />}
              </li>
            )
          })}
        </ul>
      )}
      <Pager page={r.page} pages={r.pages} onPage={r.setPage} />
    </AdminCard>
  )
}
