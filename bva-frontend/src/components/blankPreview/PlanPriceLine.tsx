import { blankPreview, pricing } from '../../content/es'
import { blankQuote, formatColones } from '../../utils/pricing'
import type { Draft } from '../../utils/blankPreview'

type PlanPriceLineProps = {
  draft: Draft
  /** Ir al paso del plan; solo si ya se puede llegar a él. */
  onSeePlans?: () => void
}

/**
 * Plan y precio de la página blanca siempre a la vista mientras se arma (como la mensualidad de la
 * modular): así la persona sabe cuánto cuesta lo que está armando antes de llegar al final.
 */
export default function PlanPriceLine({ draft, onSeePlans }: PlanPriceLineProps) {
  const quote = blankQuote(draft.plan, draft.billing)
  const plan = pricing.blankPlans.find((p) => p.id === draft.plan)?.name ?? draft.plan
  return (
    <div className="flex items-center justify-between gap-2 rounded-md bg-ink px-4 py-2 text-white">
      <p aria-live="polite" className="m-0 flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-[0.8rem]">
        <span className="text-muted-on-dark">{blankPreview.priceLine.plan(plan)}</span>
        <span className="font-display text-[1.1rem] font-bold">{formatColones(quote.perMonth)}</span>
        <span className="text-muted-on-dark">{pricing.perMonth}</span>
      </p>
      {onSeePlans && (
        <button type="button" onClick={onSeePlans} className="shrink-0 cursor-pointer text-[0.78rem] font-semibold text-blue-soft underline-offset-4 hover:underline">
          {blankPreview.priceLine.change}
        </button>
      )}
    </div>
  )
}
