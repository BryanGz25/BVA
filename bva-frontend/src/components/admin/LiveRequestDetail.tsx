import PanelState from '../panel/PanelState'
import { BTN_MAIN, Feedback, InputField, SelectField, formatMoment } from './LiveUi'
import { useAdminRequest } from '../../hooks/useAdminCrm'
import type { RequestStatus } from '../../services/panelExtrasService'
import type { Id } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'

const { requests: text } = adminLive

/** Estado y notas internas de BVA de una solicitud. */
export default function LiveRequestDetail({ id, onChanged }: { id: Id; onChanged: () => void }) {
  const r = useAdminRequest(id, onChanged)
  const data = r.detail.data
  if (!data) return <PanelState loading={r.detail.loading} error={r.detail.error} empty={false} emptyText="" onRetry={r.detail.reload} />
  return (
    <div className="grid gap-3 border-t border-edge pt-3">
      <div className="flex">
        <SelectField label={text.status} value={data.request.status} disabled={r.busy} onChange={(s) => void r.setStatus(s as RequestStatus)}>
          {Object.entries(text.statuses).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </SelectField>
      </div>
      <h3 className="text-sm font-semibold">{text.notes}</h3>
      {data.notes.length === 0 && <p className="text-dim">{text.noNotes}</p>}
      <ul className="m-0 grid list-none gap-2 p-0">
        {data.notes.map((n) => (
          <li key={n.id} className="rounded-md bg-subtle p-3">
            <p className="wrap-break-word whitespace-pre-wrap">{n.body}</p>
            <span className="text-xs text-dim">{formatMoment(n.createdAt)}</span>
          </li>
        ))}
      </ul>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void r.addNote()
        }}
        className="grid items-end gap-2 sm:grid-cols-[1fr_auto]"
      >
        <InputField label={text.note} value={r.note} onChange={r.setNote} />
        <button type="submit" disabled={r.busy || !r.note.trim()} className={`${BTN_MAIN} min-h-10`}>{text.addNote}</button>
      </form>
      <Feedback state={r.state} />
    </div>
  )
}
