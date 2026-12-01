import AdminCard, { FilterChips } from './AdminCard'
import PanelState from '../panel/PanelState'
import { useAdminDeletions } from '../../hooks/useAdminDeletions'
import { admin } from '../../content/es'

const { deletions: text } = admin
const DATE = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const FILTERS: { id: 'pending' | ''; label: string }[] = [
  { id: 'pending', label: text.pending },
  { id: '', label: text.all },
]
const BTN = 'min-h-9 cursor-pointer rounded-md border px-3 text-xs font-semibold'

/**
 * Bajas de cuenta pedidas por usuarios de empresas (Ley 8968). Datos reales de la API.
 * Completar anonimiza la cuenta y cierra sus sesiones; ambas acciones piden confirmación.
 */
export default function AdminDeletions() {
  const d = useAdminDeletions()
  return (
    <AdminCard title={text.title} lead={text.lead}>
      <div className="mb-4">
        <FilterChips options={FILTERS} value={d.status} onChange={d.setStatus} label={text.title} />
      </div>
      {d.error && <p role="alert" className="mb-4 rounded-md bg-[rgba(196,35,31,0.06)] p-3 text-sm text-error">{d.error}</p>}
      <PanelState loading={d.loading} error={false} empty={!d.loading && !d.error && d.items.length === 0} emptyText={text.empty} onRetry={d.reload} />
      {!d.loading && d.items.length > 0 && (
        <ul className="m-0 grid list-none gap-2 p-0">
          {d.items.map((r) => {
            const asking = d.asking?.id === r.id ? d.asking.action : null
            return (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line p-3 text-sm">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-semibold">{r.userEmail ? `${r.userEmail} · ${r.tenantName ?? r.tenantId}` : text.row(String(r.tenantId), String(r.userId))}</span>
                  <span className="text-xs text-muted">{DATE.format(new Date(r.createdAt))}{r.reason ? ` · «${r.reason}»` : ''}</span>
                </div>
                {r.status !== 'pending' ? (
                  <span className="rounded-full bg-mist px-2.5 py-0.5 text-xs font-semibold">{text.statuses[r.status]}</span>
                ) : asking ? (
                  <div role="alertdialog" aria-label={text.confirm[asking]} className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold">{text.confirm[asking]}</span>
                    <button type="button" onClick={() => void d.confirm()} className={`${BTN} border-error bg-error text-white`}>{text.yes}</button>
                    <button type="button" onClick={d.cancel} className={`${BTN} border-line`}>{text.no}</button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button type="button" onClick={() => d.ask(r.id, 'completed')} className={`${BTN} border-ink hover:bg-ink hover:text-white`}>{text.complete}</button>
                    <button type="button" onClick={() => d.ask(r.id, 'rejected')} className={`${BTN} border-line hover:border-ink`}>{text.reject}</button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </AdminCard>
  )
}
