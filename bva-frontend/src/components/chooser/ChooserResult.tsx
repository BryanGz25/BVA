import Button from '../ui/Button'
import PriceLine from '../pricing/PriceLine'
import { chooser, modularPlan, pricing } from '../../content/es'
import type { Recommendation } from '../../utils/chooser'

type ChooserResultProps = {
  recommendation: Recommendation | null
  alternative: Recommendation | null
  onOpen: (rec: Recommendation) => void
}

/**
 * Tarjeta con la recomendación: qué tipo de página, por qué, qué incluye y cuánto cuesta.
 * Cambia al instante con cada opción marcada y lleva al asistente con todo ya elegido.
 */
export default function ChooserResult({
  recommendation: rec,
  alternative,
  onOpen,
}: ChooserResultProps) {
  if (!rec) {
    return (
      <div className="grid min-h-64 place-items-center rounded-lg border-2 border-dashed border-line-dark p-8 text-center text-muted-on-dark">
        {chooser.empty}
      </div>
    )
  }
  const blank = rec.kind === 'blanca'
  const plan = pricing.blankPlans.find((p) => blank && p.id === rec.plan)
  const includes = blank
    ? (plan?.features ?? [])
    : modularPlan.modules.filter((m) => rec.active.includes(m.id)).map((m) => m.name)

  return (
    <div
      aria-live="polite"
      className="flex flex-col gap-5 rounded-lg border border-blue bg-ink-soft p-6 shadow-[0_30px_60px_-30px_rgba(47,91,255,0.6)]"
    >
      <div
        key={`${rec.kind}-${includes.join()}`}
        className="flex flex-col gap-1 animate-[rise_420ms_var(--ease-brand)_both]"
      >
        <span className="text-[0.75rem] font-bold tracking-[0.14em] text-blue-soft uppercase">
          {chooser.resultTitle}
        </span>
        <p className="font-display text-[1.75rem] leading-tight font-bold text-white">
          {blank
            ? `${pricing.section.blankTitle} ${plan?.name ?? ''}`
            : pricing.section.modularTitle}
        </p>
        <p className="text-[0.9rem] text-muted-on-dark">
          {blank ? chooser.blankReason : chooser.modularReason}
        </p>
      </div>

      <p className="text-[0.85rem] text-muted-on-dark">
        <span className="font-semibold text-white">{chooser.why}</span> {rec.reasons.join(', ')}.
      </p>

      <div className="flex flex-col gap-2">
        <span className="text-[0.75rem] font-bold tracking-[0.12em] text-muted-on-dark uppercase">
          {chooser.includes}
        </span>
        <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          {includes.map((item) => (
            <li
              key={item}
              className="rounded-full bg-[rgba(255,255,255,0.08)] px-3 py-1 text-[0.8rem] text-white animate-[fade-in_300ms_ease-out_both]"
            >
              {item}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-[0.75rem] font-bold tracking-[0.12em] text-muted-on-dark uppercase">
          {chooser.estimate}
        </span>
        <PriceLine quote={{ ...rec.quote, yearlySavings: 0 }} onDark />
      </div>

      <div className="flex flex-col gap-2">
        <Button onClick={() => onOpen(rec)} className="w-full">
          {blank ? chooser.goBlank : chooser.goModular} →
        </Button>
        {alternative && (
          <button
            type="button"
            onClick={() => onOpen(alternative)}
            className="cursor-pointer self-center text-[0.85rem] font-semibold text-muted-on-dark underline underline-offset-4 hover:text-white"
          >
            {chooser.other[rec.kind]}
          </button>
        )}
      </div>
    </div>
  )
}
