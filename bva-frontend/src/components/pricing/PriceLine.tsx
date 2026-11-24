import { pricing } from '../../content/es'
import { formatColones, type Billed } from '../../utils/pricing'

type PriceLineProps = {
  quote: Billed & { yearlySavings: number }
  size?: 'lg' | 'md'
  onDark?: boolean
}

/**
 * Precio por mes con su detalle: en anual, cuánto se cobra al año y cuánto ahorra.
 * El monto se anima cada vez que cambia.
 */
export default function PriceLine({ quote, size = 'lg', onDark = false }: PriceLineProps) {
  const muted = onDark ? 'text-muted-on-dark' : 'text-muted'
  const amount = size === 'lg' ? 'text-[clamp(1.75rem,4vw,2.25rem)]' : 'text-[1.35rem]'
  return (
    <div className="flex flex-col gap-1">
      <p className="m-0 flex items-baseline gap-1.5 whitespace-nowrap" aria-live="polite">
        <span key={quote.perMonth} className={`inline-block font-display leading-none font-extrabold animate-[rise_420ms_var(--ease-brand)_both] ${amount}`}>
          {formatColones(quote.perMonth)}
        </span>
        <span className={`text-[0.85rem] ${muted}`}>{pricing.perMonth}</span>
      </p>
      <p className={`m-0 text-[0.8rem] ${muted}`}>
        {quote.yearlyCharge ? pricing.billedYearly(formatColones(quote.yearlyCharge)) : pricing.billedMonthly}
      </p>
      {quote.yearlySavings > 0 && (
        <span key={quote.yearlySavings} className={`w-fit rounded-full px-2.5 py-0.5 text-[0.75rem] font-bold animate-[fade-in_300ms_ease-out_both] ${onDark ? 'bg-[rgba(94,234,212,0.14)] text-[#5eead4]' : 'bg-[rgba(15,118,110,0.12)] text-success'}`}>
          {pricing.savings(formatColones(quote.yearlySavings))}
        </span>
      )}
    </div>
  )
}
