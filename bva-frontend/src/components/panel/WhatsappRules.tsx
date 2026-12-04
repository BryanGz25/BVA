import AdminCard from '../admin/AdminCard'
import PanelState from './PanelState'
import { BTN_LINE, BTN_MAIN, Feedback, INPUT } from '../admin/LiveUi'
import { useWhatsappRules } from '../../hooks/useWhatsappRules'
import { panel } from '../../content/es'

const text = panel.whatsapp.rules
const DANGER = 'min-h-9 cursor-pointer rounded-md border border-error bg-error px-3 text-xs font-semibold text-white'

/** Respuestas automáticas por palabra clave (solo dueño y administrador). */
export default function WhatsappRules() {
  const r = useWhatsappRules()
  return (
    <AdminCard title={text.title} lead={text.lead}>
      <form
        className="mb-6 grid gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          void r.save()
        }}
      >
        <label className="grid gap-1 text-sm text-fg">
          {text.contains}
          <input className={INPUT} required maxLength={200} value={r.contains} disabled={r.action.busy} onChange={(e) => r.setContains(e.target.value)} />
        </label>
        <label className="grid gap-1 text-sm text-fg">
          {text.reply}
          <textarea className={`${INPUT} py-2`} required maxLength={1200} rows={3} value={r.reply} disabled={r.action.busy} onChange={(e) => r.setReply(e.target.value)} />
        </label>
        <div className="flex flex-wrap gap-2">
          <button className={BTN_MAIN} disabled={r.action.busy}>{r.editing ? text.save : text.create}</button>
          {r.editing && <button type="button" className={BTN_LINE} disabled={r.action.busy} onClick={r.cancel}>{text.cancel}</button>}
        </div>
        <div aria-live="polite">
          <Feedback state={r.action.state} />
        </div>
      </form>
      <PanelState loading={r.loading} error={r.error} empty={!r.items.length} emptyText={text.empty} onRetry={r.reload} />
      {!r.loading && !r.error && r.items.length > 0 && (
        <ul className="m-0 grid list-none gap-2 p-0">
          {r.items.map((rule) => (
            <li key={rule.id} className="grid gap-2 rounded-md border border-edge bg-surface p-3 text-sm text-fg">
              <p className="m-0 wrap-break-word"><span className="text-dim">{text.when}:</span> <strong>{rule.contains}</strong></p>
              <p className="m-0 whitespace-pre-wrap wrap-break-word"><span className="text-dim">{text.answer}:</span> {rule.reply}</p>
              {r.asking?.id === rule.id ? (
                <div role="alertdialog" aria-label={text.confirm(rule.contains)} className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold">{text.confirm(rule.contains)}</span>
                  <button type="button" className={DANGER} disabled={r.action.busy} onClick={() => void r.confirmRemove()}>{text.yes}</button>
                  <button type="button" className={BTN_LINE} disabled={r.action.busy} onClick={r.keep}>{text.no}</button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={BTN_LINE} disabled={r.action.busy} onClick={() => r.edit(rule)}>{text.edit}</button>
                  <button type="button" className={BTN_LINE} disabled={r.action.busy} onClick={() => r.ask(rule)}>{text.remove}</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </AdminCard>
  )
}
