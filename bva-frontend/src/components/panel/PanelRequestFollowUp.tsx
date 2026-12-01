import PanelState from './PanelState'
import { BTN_MAIN, Feedback, INPUT, SelectField, formatMoment } from '../admin/LiveUi'
import { useRequestFollowUp } from '../../hooks/useRequestFollowUp'
import type { RequestStatus } from '../../services/panelExtrasService'
import { panel, panelExtras } from '../../content/es'

const { requests: text } = panelExtras

/** Estado, responsable y notas internas de una solicitud de un cliente. */
export default function PanelRequestFollowUp({ id, onStatus }: { id: number | string; onStatus: (id: string, status: RequestStatus) => void }) {
  const f = useRequestFollowUp(id, onStatus)
  const data = f.followUp
  if (!data || f.error) {
    return (
      <div className="border-t border-line pt-3 md:col-span-4">
        {f.error ? <p role="alert" className="mb-2 text-sm text-error">{text.loadFailed}</p> : <p className="mb-2 text-sm text-muted">{text.loading}</p>}
        <PanelState loading={f.loading} error={f.error} empty={false} emptyText="" onRetry={f.reload} />
      </div>
    )
  }
  return (
    <div className="grid gap-3 border-t border-line pt-3 text-sm md:col-span-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField label={text.status} value={data.request.status} disabled={f.busy} onChange={(s) => void f.update({ status: s as RequestStatus })}>
          {Object.entries(panel.requests.statuses).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </SelectField>
        <SelectField label={text.assignee} value={data.request.assignedTo ?? ''} disabled={f.busy} onChange={(v) => void f.update({ assignedTo: v || null })}>
          <option value="">{text.nobody}</option>
          {f.assignees.map((p) => (
            <option key={p.id} value={p.id}>{p.fullName}</option>
          ))}
        </SelectField>
      </div>
      <div>
        <h3 className="font-semibold">{text.notes}</h3>
        <p className="text-xs text-muted">{text.notesHelp}</p>
      </div>
      {data.notes.length === 0 && <p className="text-muted">{text.noNotes}</p>}
      <ul className="m-0 grid list-none gap-2 p-0">
        {data.notes.map((n) => (
          <li key={n.id} className="rounded-md bg-mist p-3">
            <p className="break-words whitespace-pre-wrap">{n.body}</p>
            <span className="text-xs text-muted">{n.author ? `${n.author} · ` : ''}{formatMoment(n.createdAt)}</span>
          </li>
        ))}
      </ul>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void f.addNote()
        }}
        className="grid items-end gap-2 sm:grid-cols-[1fr_auto]"
      >
        <label className="flex flex-col gap-1 text-xs font-semibold">
          {text.note}
          <textarea rows={2} maxLength={2000} value={f.note} onChange={(e) => f.setNote(e.target.value)} className={`${INPUT} py-2`} />
        </label>
        <button type="submit" disabled={f.busy || !f.note.trim()} className={`${BTN_MAIN} min-h-10`}>{text.addNote}</button>
      </form>
      <Feedback state={f.state} />
    </div>
  )
}
