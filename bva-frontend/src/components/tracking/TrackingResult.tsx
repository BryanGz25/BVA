import Button from '../ui/Button'
import JourneySteps from '../ui/JourneySteps'
import { journeyStage } from '../../hooks/useTracking'
import { PATHS } from '../../routing/paths'
import { tracking as text } from '../../content/es'
import type { TrackedRequest } from '../../services/trackingService'

const DATE = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'long', year: 'numeric' })
const formatDate = (iso: string) => DATE.format(new Date(iso))

/** Estado de una solicitud: qué es, en qué etapa va y qué sigue. */
export default function TrackingResult({ request }: { request: TrackedRequest }) {
  const stage = journeyStage(request.status)
  const status = text.statuses[request.status]
  const closed = stage === null
  return (
    <section
      aria-live="polite"
      className="flex flex-col gap-6 rounded-lg border border-line bg-white p-6 animate-[rise_420ms_var(--ease-brand)_both]"
    >
      <header className="flex flex-col gap-2">
        <span className="text-[0.75rem] font-semibold tracking-[0.12em] text-muted uppercase">
          {text.offerings[request.offering ?? 'none']}
        </span>
        <h2 className="font-mono text-[1.3rem] break-all">{text.resultTitle(request.code)}</h2>
        <div className="flex flex-wrap items-center gap-3 text-[0.85rem] text-muted">
          <span
            className={`rounded-full px-3 py-1 font-semibold ${closed ? 'bg-mist text-ink' : 'bg-[rgba(47,91,255,0.1)] text-blue-strong'}`}
          >
            {status.label}
          </span>
          <span>{text.sentOn(formatDate(request.createdAt))}</span>
          <span>{text.updatedOn(formatDate(request.updatedAt))}</span>
        </div>
        <p className="text-muted">{status.text}</p>
      </header>

      {closed ? (
        <Button to={PATHS.contact} className="self-start">
          {text.newRequest}
        </Button>
      ) : (
        <JourneySteps current={stage} withHeading={false} />
      )}
    </section>
  )
}
