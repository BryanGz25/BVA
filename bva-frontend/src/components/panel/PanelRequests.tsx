import AdminCard from '../admin/AdminCard'
import PanelState from './PanelState'
import CrmRequestActions from '../crm/CrmRequestActions'
import PanelRequestFollowUp from './PanelRequestFollowUp'
import { BTN_LINE } from '../admin/LiveUi'
import { usePanelRequests } from '../../hooks/usePanelData'
import { useRequestList } from '../../hooks/useRequestFollowUp'
import { panel, panelExtras } from '../../content/es'

const DATE = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const { requests: text } = panel
const TONE: Record<string, string> = {
  new: 'bg-[rgba(47,91,255,0.1)] text-blue-strong dark:text-blue-soft',
  in_progress: 'bg-[rgba(245,158,11,0.15)] text-[#92400e]',
  won: 'bg-[rgba(15,118,110,0.12)] text-success',
}

/**
 * Solicitudes que dejaron los clientes en la página de la empresa. En computadora es una tabla;
 * en celular, una tarjeta por solicitud (sin desplazarse de lado).
 */
export default function PanelRequests({ canConvert = false }: { canConvert?: boolean }) {
  const { data, loading, error, reload, page, pages, setPage } = usePanelRequests()
  const follow = useRequestList()
  const items = (data?.items ?? []).map((r) => ({ ...r, status: follow.statuses[String(r.id)] ?? r.status }))
  return (
    <AdminCard title={text.title} lead={text.lead}>
      <PanelState loading={loading} error={error} empty={!loading && !error && items.length === 0} emptyText={text.empty} onRetry={reload} />
      {!loading && !error && items.length > 0 && (
        <>
          <ul className="m-0 grid list-none gap-3 p-0">
            {items.map((r) => (
              <li key={r.id} className="grid gap-2 rounded-md border border-edge p-4 md:grid-cols-[9rem_14rem_1fr_auto] md:items-start md:gap-4">
                <span className="text-xs text-dim">{DATE.format(new Date(r.createdAt))}</span>
                <span className="flex min-w-0 flex-col text-sm">
                  <span className="font-semibold">{r.name}</span>
                  <a href={`mailto:${r.email}`} className="break-all text-blue-strong dark:text-blue-soft">{r.email}</a>
                  {r.phone && <span className="text-dim">{r.phone}</span>}
                </span>
                <p className="text-sm wrap-break-word text-fg">{r.message}</p>
                <span className="flex flex-col items-start gap-1 md:items-end">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONE[r.status] ?? 'bg-subtle text-dim'}`}>{text.statuses[r.status]}</span>
                  <span className="font-mono text-[0.7rem] text-dim">{r.code}</span>
                  <button
                    type="button"
                    aria-expanded={follow.open === String(r.id)}
                    aria-label={`${follow.open === String(r.id) ? panelExtras.requests.close : panelExtras.requests.manage} ${r.name}`}
                    onClick={() => follow.toggle(String(r.id))}
                    className={BTN_LINE}
                  >
                    {follow.open === String(r.id) ? panelExtras.requests.close : panelExtras.requests.manage}
                  </button>
                </span>
                {follow.open === String(r.id) && <PanelRequestFollowUp id={r.id} onStatus={follow.setStatus} />}
                {canConvert && (
                  <div className="md:col-span-4">
                    <CrmRequestActions id={r.id} />
                  </div>
                )}
              </li>
            ))}
          </ul>
          {pages > 1 && (
            <nav aria-label={text.page(page, pages)} className="mt-4 flex items-center justify-between gap-3 text-sm">
              <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="min-h-10 cursor-pointer rounded-md border border-edge px-3 font-semibold disabled:opacity-40">
                ← {text.prev}
              </button>
              <span className="text-dim">{text.page(page, pages)}</span>
              <button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)} className="min-h-10 cursor-pointer rounded-md border border-edge px-3 font-semibold disabled:opacity-40">
                {text.next} →
              </button>
            </nav>
          )}
        </>
      )}
    </AdminCard>
  )
}
