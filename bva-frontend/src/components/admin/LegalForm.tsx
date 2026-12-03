import { BTN_LINE, BTN_MAIN, Feedback, INPUT, InputField } from './LiveUi'
import type { AdminLegalState } from '../../hooks/useAdminLegal'
import { LEGAL_LIMITS } from '../../utils/legalForm'
import { adminLive } from '../../content/es'

const text = adminLive.legal

/** Borrador de una versión nueva, con confirmación antes de publicar. */
export default function LegalForm({ l }: { l: AdminLegalState }) {
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        l.review()
      }}
      className="grid gap-3"
    >
      <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
        <InputField label={text.version} value={l.form.version} onChange={(v) => l.change('version', v)} />
        <InputField label={text.titleField} value={l.form.title} onChange={(v) => l.change('title', v)} />
      </div>
      <label className="grid gap-1 text-xs font-semibold">
        {text.body}
        <textarea
          rows={16}
          maxLength={LEGAL_LIMITS.body}
          value={l.form.body}
          onChange={(e) => l.change('body', e.target.value)}
          className={`${INPUT} py-2`}
        />
        <span className="font-normal text-dim">{text.count(l.form.body.length, LEGAL_LIMITS.body)}</span>
      </label>
      {l.confirming ? (
        <div role="alertdialog" aria-label={text.question(l.confirming.version)} className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">{text.question(l.confirming.version)}</span>
          <button type="button" disabled={l.busy} onClick={() => void l.publish()} className={BTN_MAIN}>{text.yes}</button>
          <button type="button" disabled={l.busy} onClick={l.cancel} className={BTN_LINE}>{text.no}</button>
        </div>
      ) : (
        <button type="submit" disabled={l.busy} className={`${BTN_MAIN} min-h-10 w-fit`}>{text.publish}</button>
      )}
      <Feedback state={l.state} />
    </form>
  )
}
