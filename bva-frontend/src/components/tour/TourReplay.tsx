import { tour as text } from '../../content/es'
import type { GuidedTourApi } from '../../hooks/useGuidedTour'

/** Botón pequeño «¿Cómo funciona?» para volver a ver el recorrido; cabe junto al progreso. */
export default function TourReplay({ api, compact = false }: { api: GuidedTourApi; compact?: boolean }) {
  return (
    <button
      type="button"
      onClick={api.start}
      className={`inline-flex cursor-pointer items-center gap-1.5 self-start rounded-full border border-[rgba(47,91,255,0.3)] font-semibold text-blue-strong hover:bg-[rgba(47,91,255,0.08)] ${compact ? 'min-h-7 px-2 text-[0.75rem]' : 'min-h-9 px-3 text-[0.8rem]'}`}
    >
      <span aria-hidden="true" className="grid size-4.5 place-items-center rounded-full bg-blue text-[0.65rem] text-white">
        ?
      </span>
      {text.replay}
    </button>
  )
}
