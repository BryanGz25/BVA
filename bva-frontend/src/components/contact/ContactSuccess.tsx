import Button from '../ui/Button'
import JourneySteps from '../ui/JourneySteps'
import { useCopy } from '../../hooks/useCopy'
import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import { PATHS } from '../../routing/paths'
import { contact } from '../../content/es'
import type { TrackingPrefill } from '../../services/trackingService'

const { success: text } = contact

type ContactSuccessProps = { trackingCode: string | null; email: string; onAnother: () => void }

/**
 * Lo que ve la persona al enviar: confirmación, su código de seguimiento para copiar y el camino
 * que sigue su solicitud. El botón de seguimiento lleva el código y el correo ya escritos.
 */
export default function ContactSuccess({ trackingCode, email, onAnother }: ContactSuccessProps) {
  const { copied, copy } = useCopy(trackingCode ?? '')
  const titleRef = useFocusOnMount<HTMLHeadingElement>()
  const prefill: TrackingPrefill = { tracking: { code: trackingCode ?? '', email } }
  return (
    <div
      role="status"
      className="flex flex-col gap-6 rounded-lg bg-white p-[clamp(1.5rem,4vw,3rem)] text-ink animate-[rise_520ms_var(--ease-brand)_both]"
    >
      <div className="flex flex-col gap-2">
        <span aria-hidden="true" className="grid size-12 place-items-center rounded-full bg-success text-[1.4rem] font-bold text-white">
          ✓
        </span>
        <h2 ref={titleRef} tabIndex={-1} className="scroll-mt-[calc(var(--spacing-header)+2rem)] text-[1.6rem] outline-none">
          {text.title}
        </h2>
        <p className="text-muted">{text.text(email)}</p>
      </div>

      {trackingCode && (
        <div className="flex flex-col gap-3 rounded-md border-2 border-dashed border-blue bg-mist p-5">
          <span className="text-[0.75rem] font-semibold tracking-[0.12em] text-muted uppercase">{text.codeLabel}</span>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-[1.4rem] font-bold tracking-wider break-all">{trackingCode}</span>
            <button
              type="button"
              onClick={copy}
              className="inline-flex min-h-10 cursor-pointer items-center rounded-md border border-line bg-white px-3 text-[0.85rem] font-semibold hover:bg-white/60"
            >
              {copied ? `✓ ${text.copied}` : text.copy}
            </button>
          </div>
          <p className="text-[0.875rem] text-muted">{text.codeHelp}</p>
          <span aria-live="polite" className="sr-only">{copied ? text.copied : ''}</span>
        </div>
      )}

      <JourneySteps current={1} />

      <div className="flex flex-wrap gap-3">
        {trackingCode && (
          <Button to={PATHS.tracking} state={prefill}>
            {text.track}
          </Button>
        )}
        <Button variant="secondary" onClick={onAnother}>
          {text.another}
        </Button>
      </div>
    </div>
  )
}
