import { chooser, pricing } from '../../content/es'
import { formatColones } from '../../utils/pricing'
import type { Recommendation } from '../../utils/chooser'

type ChooserMiniBarProps = { recommendation: Recommendation | null; targetId: string }

/**
 * Solo en celular: barra fija abajo con la recomendación y su precio, que cambia al marcar
 * cada opción. "Ver" baja hasta la tarjeta completa.
 */
export default function ChooserMiniBar({ recommendation: rec, targetId }: ChooserMiniBarProps) {
  if (!rec) return null
  const name = rec.kind === 'blanca' ? pricing.section.blankTitle : pricing.section.modularTitle
  return (
    <div className="sticky bottom-3 z-20 hidden max-[960px]:block">
      <a
        href={`#${targetId}`}
        className="flex items-center justify-between gap-3 rounded-full border border-blue bg-ink-soft py-2 pr-[4.75rem] pl-4 text-white no-underline shadow-[0_12px_30px_-10px_rgba(47,91,255,0.7)] animate-[rise_320ms_var(--ease-brand)_both]"
      >
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="text-[0.65rem] font-bold tracking-[0.12em] text-blue-soft uppercase">
            {chooser.resultTitle}
          </span>
          <span
            key={`${name}-${rec.quote.perMonth}`}
            className="truncate text-[0.8rem] font-semibold animate-[fade-in_250ms_ease-out_both]"
          >
            {name} · {formatColones(rec.quote.perMonth)} {pricing.perMonth}
          </span>
        </span>
        <span className="shrink-0 text-[0.8rem] font-bold text-blue-soft">{chooser.see} ↓</span>
      </a>
    </div>
  )
}
