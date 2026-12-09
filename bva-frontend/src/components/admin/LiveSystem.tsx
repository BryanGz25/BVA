import AdminCard, { Badge } from './AdminCard'
import PanelState from '../panel/PanelState'
import { BTN_LINE, BTN_MAIN, Feedback } from './LiveUi'
import { useAdminSystem } from '../../hooks/useAdminOps'
import { adminLive } from '../../content/es'

const { system: text } = adminLive
const DOT = { ok: 'bg-success', off: 'bg-dim', error: 'bg-error' } as const

/** Estado del sistema: cada pieza con su estado y detalle, datos del servidor y prueba de correo. */
export default function LiveSystem() {
  const s = useAdminSystem()
  const data = s.status.data
  return (
    <AdminCard
      title={text.title}
      lead={text.lead}
      actions={<button type="button" onClick={s.status.reload} disabled={s.status.loading} className={BTN_LINE}>{text.reload}</button>}
    >
      {!data ? (
        <PanelState loading={s.status.loading} error={s.status.error} empty={false} emptyText="" onRetry={s.status.reload} />
      ) : (
        <div className="grid gap-6">
          <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-3">
            {data.checks.map((check) => (
              <li key={check.id} className="grid gap-1 rounded-xl border border-edge bg-surface p-4 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <span aria-hidden="true" className={`size-2.5 rounded-full ${DOT[check.state]}`} />
                    {text.names[check.id]}
                  </span>
                  <Badge>{text.states[check.state]}</Badge>
                </div>
                <span className="text-sm break-words text-dim">{check.detail}{check.ms !== undefined ? ` · ${text.ms(check.ms)}` : ''}</span>
              </li>
            ))}
          </ul>
          <p className="m-0 text-sm text-dim">
            {text.runtime}: {text.environment[data.runtime.environment]} · {text.node} {data.runtime.node} · {text.uptime(data.runtime.uptimeMinutes)} · {text.memory(data.runtime.memoryMb)}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => void s.testMail()} disabled={s.busy} className={BTN_MAIN}>{text.smtpTest}</button>
            <Feedback state={s.state} />
          </div>
        </div>
      )}
    </AdminCard>
  )
}
