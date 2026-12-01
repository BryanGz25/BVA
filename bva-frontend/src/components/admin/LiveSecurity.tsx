import AdminCard from './AdminCard'
import PanelState from '../panel/PanelState'
import { BTN_LINE, BTN_MAIN, Feedback, InputField, formatMoment } from './LiveUi'
import { useAdminSecurity } from '../../hooks/useAdminSecurity'
import { adminLive } from '../../content/es'

const { security: text } = adminLive
const ROW = 'flex flex-wrap items-center justify-between gap-3 rounded-md border border-line p-3 text-sm'

/** Bloqueos (liberar o bloquear una IP) y sesiones abiertas (cerrarlas). */
export default function LiveSecurity() {
  const s = useAdminSecurity()
  const blocks = s.blocks.data?.items ?? []
  const sessions = s.sessions.data?.items ?? []
  return (
    <div className="grid gap-6">
      <Feedback state={s.state} />
      <AdminCard title={text.blocksTitle} lead={text.blocksLead}>
        <PanelState loading={s.blocks.loading && !s.blocks.data} error={s.blocks.error} empty={!s.blocks.loading && !s.blocks.error && blocks.length === 0} emptyText={text.noBlocks} onRetry={s.blocks.reload} />
        <ul className="m-0 grid list-none gap-2 p-0">
          {blocks.map((b) => (
            <li key={b.id} className={ROW}>
              <span className="flex min-w-0 flex-col">
                <span className="font-semibold break-all">{b.label}</span>
                <span className="text-xs text-muted">{b.reason} · {formatMoment(b.createdAt)}</span>
              </span>
              <button type="button" disabled={s.busy} onClick={() => void s.release(b.id)} aria-label={`${text.release} ${b.label}`} className={BTN_LINE}>{text.release}</button>
            </li>
          ))}
        </ul>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void s.block()
          }}
          className="mt-5 grid items-end gap-3 border-t border-line pt-4 sm:grid-cols-[12rem_1fr_auto]"
        >
          <h3 className="text-sm font-semibold sm:col-span-3">{text.manualTitle}</h3>
          <InputField label={text.ip} value={s.ip} onChange={s.setIp} />
          <InputField label={text.reason} value={s.reason} onChange={s.setReason} />
          <button type="submit" disabled={s.busy} className={`${BTN_MAIN} min-h-10`}>{text.block}</button>
        </form>
      </AdminCard>
      <AdminCard title={text.sessionsTitle} lead={text.sessionsLead}>
        <PanelState loading={s.sessions.loading && !s.sessions.data} error={s.sessions.error} empty={!s.sessions.loading && !s.sessions.error && sessions.length === 0} emptyText={text.noSessions} onRetry={s.sessions.reload} />
        <ul className="m-0 grid list-none gap-2 p-0">
          {sessions.map((x) => (
            <li key={x.id} className={ROW}>
              <span className="flex min-w-0 flex-col">
                <span className="font-semibold">{x.email ?? text.sessionRow(text.sessionKinds[x.kind], String(x.subjectId))}</span>
                <span className="text-xs text-muted">{x.email ? `${x.tenantName ?? text.sessionKinds[x.kind]} · ` : ''}{x.ip} · {formatMoment(x.lastActivityAt)}</span>
              </span>
              <button type="button" disabled={s.busy} onClick={() => void s.revoke(x.id)} aria-label={`${text.revoke} ${x.email ?? x.ip}`} className={BTN_LINE}>{text.revoke}</button>
            </li>
          ))}
        </ul>
      </AdminCard>
    </div>
  )
}
