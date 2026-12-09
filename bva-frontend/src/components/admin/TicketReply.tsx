import { BTN_MAIN, INPUT, SelectField } from './LiveUi'
import type { useAdminTicket } from '../../hooks/useAdminTickets'
import { adminLive } from '../../content/es'

const text = adminLive.support

/** Responder a la empresa (le llega por correo) o dejar una nota interna del equipo. */
export default function TicketReply({ reply: r }: { reply: ReturnType<typeof useAdminTicket> }) {
  const note = r.kind === 'note'
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void r.send()
      }}
      className="grid gap-3 rounded-xl border border-edge p-4"
    >
      <fieldset className="m-0 flex flex-wrap gap-4 border-0 p-0 text-sm">
        <legend className="mb-2 text-xs font-semibold">{text.kind}</legend>
        {(['reply', 'note'] as const).map((kind) => (
          <label key={kind} className="flex cursor-pointer items-center gap-2">
            <input type="radio" name="ticket-kind" value={kind} checked={r.kind === kind} onChange={() => r.setKind(kind)} />
            {kind === 'reply' ? text.reply : text.note}
          </label>
        ))}
      </fieldset>
      <label className="flex flex-col gap-1 text-xs font-semibold">
        {text.message}
        <textarea value={r.body} rows={5} maxLength={5000} onChange={(e) => r.setBody(e.target.value)} className={`${INPUT} min-h-32 py-2 leading-relaxed`} />
        <span className="font-normal text-dim">{note ? text.noteHelp : text.replyHelp}</span>
      </label>
      <div className="flex flex-wrap items-end gap-3">
        {!note && (
          <SelectField label={text.after} value={r.after} onChange={(v) => r.setAfter(v as typeof r.after)}>
            {Object.entries(text.afterOptions).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </SelectField>
        )}
        <button type="submit" disabled={r.busy || !r.body.trim()} className={`${BTN_MAIN} min-h-10`}>{note ? text.saveNote : text.send}</button>
      </div>
    </form>
  )
}
