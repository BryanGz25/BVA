import { modularPlan, pricing } from '../../content/es'
import { formatColones, type ModularQuote } from '../../utils/pricing'
import { useValueDelta } from '../../hooks/useWizardUi'

type MonthlyTotalProps = { quote: ModularQuote; count: number }

const { guide } = modularPlan

/**
 * Mensualidad del plan, siempre a la vista. Se anuncia al cambiar (aria-live), hace una pequeña
 * animación cada vez que sube o baja y muestra cuánto ahorra al año.
 */
export default function MonthlyTotal({ quote, count }: MonthlyTotalProps) {
  const change = useValueDelta(quote.perMonth)
  return (
    <div className="relative flex flex-wrap items-end justify-between gap-x-4 gap-y-2 rounded-md bg-ink p-4 text-white">
      {change.delta !== 0 && (
        <span
          key={change.id}
          aria-hidden="true"
          className={`pointer-events-none absolute -top-3 right-4 rounded-full px-2.5 py-1 text-[0.75rem] font-bold shadow-md animate-toast-in ${change.delta > 0 ? 'bg-blue text-white' : 'bg-success text-white'}`}
        >
          {change.delta > 0 ? '+' : '−'}
          {formatColones(Math.abs(change.delta))}
        </span>
      )}
      <div className="flex flex-col gap-1">
        <span className="text-[0.75rem] font-semibold tracking-[0.12em] text-muted-on-dark uppercase">{guide.monthly}</span>
        <span className="text-[0.8rem] text-muted-on-dark">{guide.modulesCount(count)}</span>
        {quote.yearlySavings > 0 && (
          <span key={quote.yearlySavings} className="w-fit rounded-full bg-[rgba(94,234,212,0.14)] px-2 py-0.5 text-[0.7rem] font-bold text-[#5eead4] animate-[fade-in_300ms_ease-out_both]">
            {pricing.savings(formatColones(quote.yearlySavings))}
          </span>
        )}
      </div>
      <p aria-live="polite" className="m-0 flex items-baseline gap-1.5 whitespace-nowrap">
        <span key={quote.perMonth} className="inline-block font-display text-[clamp(1.35rem,5vw,1.6rem)] leading-none font-extrabold animate-tick">
          {formatColones(quote.perMonth)}
        </span>
        <span className="text-[0.85rem] text-muted-on-dark">{pricing.perMonth}</span>
      </p>
    </div>
  )
}
