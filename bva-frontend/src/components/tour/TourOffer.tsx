import { tour as text } from '../../content/es'
import type { GuidedTourApi } from '../../hooks/useGuidedTour'

/**
 * Invitación a ver el recorrido la primera vez. Cuando la persona la cierra o la usa,
 * queda un botón pequeño «¿Cómo funciona?» para volver a verlo cuando quiera.
 */
export default function TourOffer({ api }: { api: GuidedTourApi }) {
  if (!api.offerVisible) {
    return (
      <button
        type="button"
        onClick={api.start}
        className="inline-flex min-h-9 cursor-pointer items-center gap-2 self-start rounded-full border border-[rgba(47,91,255,0.3)] px-3 text-[0.8rem] font-semibold text-blue-strong hover:bg-[rgba(47,91,255,0.08)]"
      >
        <span aria-hidden="true" className="grid size-5 place-items-center rounded-full bg-blue text-[0.7rem] text-white">
          ?
        </span>
        {text.replay}
      </button>
    )
  }
  return (
    <div
      role="note"
      className="flex flex-col gap-3 rounded-md border border-[rgba(47,91,255,0.25)] bg-[rgba(47,91,255,0.06)] p-4 animate-[rise_420ms_var(--ease-brand)_both]"
    >
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-blue text-[0.85rem] font-bold text-white">
          ?
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <p className="font-semibold text-ink">{text.offerTitle}</p>
          <p className="text-[0.875rem] leading-snug text-muted">{text.offerText}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 pl-10">
        <button
          type="button"
          onClick={api.start}
          className="inline-flex min-h-10 cursor-pointer items-center rounded-md bg-blue px-4 text-[0.875rem] font-semibold text-white hover:bg-blue-strong"
        >
          {text.start}
        </button>
        <button
          type="button"
          onClick={api.dismissOffer}
          className="inline-flex min-h-10 cursor-pointer items-center rounded-md px-3 text-[0.875rem] font-semibold text-blue-strong hover:bg-[rgba(47,91,255,0.1)]"
        >
          {text.later}
        </button>
      </div>
    </div>
  )
}
