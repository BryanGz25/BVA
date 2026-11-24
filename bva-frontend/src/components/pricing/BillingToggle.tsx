import { pricing } from '../../content/es'
import type { Billing } from '../../utils/pricing'

type BillingToggleProps = {
  value: Billing
  onChange: (value: Billing) => void
  onDark?: boolean
  className?: string
}

const OPTIONS: Billing[] = ['mensual', 'anual']

/** Selector de forma de pago. El anual lleva la etiqueta "2 meses gratis" para invitar a elegirlo. */
export default function BillingToggle({ value, onChange, onDark = false, className = '' }: BillingToggleProps) {
  const track = onDark ? 'bg-ink-soft border-line-dark' : 'bg-mist border-line'
  return (
    <div role="radiogroup" aria-label={pricing.billing.group} className={`inline-flex rounded-full border p-1 ${track} ${className}`}>
      {OPTIONS.map((option) => {
        const on = value === option
        const tone = on
          ? onDark
            ? 'bg-white text-ink'
            : 'bg-ink text-white'
          : onDark
            ? 'text-muted-on-dark hover:text-white'
            : 'text-muted hover:text-ink'
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(option)}
            className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-4 text-[0.875rem] font-semibold transition-colors duration-[200ms] ease-brand ${tone}`}
          >
            {pricing.billing[option]}
            {option === 'anual' && (
              <span className={`rounded-full px-2 py-0.5 text-[0.65rem] font-bold tracking-[0.04em] uppercase ${on ? 'bg-success text-white' : 'bg-[rgba(15,118,110,0.12)] text-success'}`}>
                {pricing.billing.annualBadge}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
