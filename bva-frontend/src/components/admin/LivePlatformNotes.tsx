import AdminCard from './AdminCard'
import PanelState from '../panel/PanelState'
import { BTN_LINE, BTN_MAIN, INPUT, Feedback, Pager, formatMoment } from './LiveUi'
import { usePlatformNotes } from '../../hooks/usePlatformNotes'
import { adminLive } from '../../content/es'
const text = adminLive.notes
export default function LivePlatformNotes({ tenantId }: { tenantId?: string }) {
  const a = usePlatformNotes(tenantId)
  return (
    <AdminCard title={text.title} lead={text.lead}>
      {!tenantId && (
        <label className="mb-4 grid gap-1 text-sm text-fg">
          {text.filter}
          <select className={INPUT} value={a.tenantId} onChange={(e) => a.filter(e.target.value)}>
            <option value="">{text.allCompanies}</option>
            {a.tenants.map((t) => (
              <option key={t.id} value={String(t.id)}>{t.name}</option>
            ))}
          </select>
        </label>
      )}
      <form
        className="mb-6 grid gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          void a.save()
        }}
      >
        {!tenantId && (
          <label className="grid gap-1 text-sm text-fg">
            {text.company}
            <select
              className={INPUT}
              required
              value={a.company}
              disabled={!!a.editing || a.action.busy}
              onChange={(e) => a.setCompany(e.target.value)}
            >
              <option value="">{text.choose}</option>
              {a.tenants.map((t) => (
                <option key={t.id} value={String(t.id)}>{t.name}</option>
              ))}
            </select>
          </label>
        )}
        <label className="grid gap-1 text-sm text-fg">
          {text.body}
          <textarea
            className={INPUT}
            required
            maxLength={2000}
            value={a.body}
            disabled={a.action.busy}
            onChange={(e) => a.setBody(e.target.value)}
          />
        </label>
        <div className="flex gap-2">
          <button className={BTN_MAIN} disabled={a.action.busy}>
            {a.editing ? text.save : text.create}
          </button>
          {a.editing && (
            <button type="button" className={BTN_LINE} disabled={a.action.busy} onClick={a.cancel}>
              {text.cancel}
            </button>
          )}
        </div>
        <Feedback state={a.action.state} />
      </form>
      <PanelState
        loading={a.loading}
        error={a.error}
        empty={!a.data?.items.length}
        emptyText={text.empty}
        onRetry={a.reload}
      />
      {!a.loading &&
        !a.error &&
        a.data?.items.map((note) => (
          <article
            key={note.id}
            className="mb-3 grid gap-2 rounded-md border border-edge bg-surface p-4 text-fg"
          >
            <p className="text-sm text-dim">
              {note.tenant ?? text.unknown} · {note.author ?? text.unknown} ·{' '}
              {formatMoment(note.updatedAt)}
            </p>
            <p className="whitespace-pre-wrap wrap-break-word">{note.body}</p>
            <button
              type="button"
              className={`${BTN_LINE} justify-self-start`}
              disabled={a.action.busy}
              onClick={() => a.edit(note)}
            >
              {text.edit}
            </button>
          </article>
        ))}
      <Pager page={a.page} pages={a.data?.pages ?? 1} onPage={a.setPage} />
    </AdminCard>
  )
}
