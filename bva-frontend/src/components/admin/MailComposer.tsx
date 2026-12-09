import ToggleChips from './ToggleChips'
import { BTN_LINE, BTN_MAIN, Feedback, INPUT } from './LiveUi'
import type { AdminMailApi } from '../../hooks/useAdminMail'
import { adminLive } from '../../content/es'

const { mail: text } = adminLive
const TEMPLATES = [...text.presets.map((p) => ({ id: p.id, label: p.label })), { id: 'blank', label: text.blank }]

/** Plantilla, asunto y mensaje; el envío pide confirmar con el número de destinatarios. */
export default function MailComposer({ mail }: { mail: AdminMailApi }) {
  const { presetId, choosePreset, subject, setSubject, body, setBody, send, confirming, cancel, canSend, preview, state } = mail
  const sending = state.status === 'sending'
  return (
    <section aria-label={text.title} className="grid content-start gap-5">
      <div className="grid gap-2">
        <ToggleChips label={text.templates} options={TEMPLATES} selected={[presetId]} onToggle={choosePreset} />
        <p className="text-xs text-dim">{text.templateHelp}</p>
      </div>
      <label className="flex flex-col gap-1 text-xs font-semibold">
        {text.subject}
        <input value={subject} maxLength={150} onChange={(e) => setSubject(e.target.value)} className={INPUT} />
      </label>
      <label className="flex flex-col gap-1 text-xs font-semibold">
        {text.body}
        <textarea
          value={body}
          rows={12}
          maxLength={8000}
          onChange={(e) => setBody(e.target.value)}
          className={`${INPUT} min-h-64 py-2 leading-relaxed`}
        />
        <span className="font-normal text-dim">{text.bodyHelp}</span>
      </label>
      <div className="flex flex-wrap items-center gap-3">
        {confirming && preview ? (
          <>
            <p className="text-sm font-semibold">{text.confirm(preview.recipients)}</p>
            <button type="button" onClick={() => void send()} className={BTN_MAIN}>{text.confirmYes}</button>
            <button type="button" onClick={cancel} className={BTN_LINE}>{text.confirmNo}</button>
          </>
        ) : (
          <button type="button" disabled={!canSend || sending} onClick={() => void send()} className={`${BTN_MAIN} disabled:cursor-not-allowed disabled:opacity-50`}>
            {sending ? text.sending : `${text.send} →`}
          </button>
        )}
      </div>
      <Feedback state={state} />
    </section>
  )
}
