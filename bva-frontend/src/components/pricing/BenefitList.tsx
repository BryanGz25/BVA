import { pricing } from '../../content/es'
import type { BenefitView } from '../../utils/pricing'

type BenefitListProps = { benefits: readonly BenefitView[]; title?: string; onDark?: boolean }

/**
 * Beneficios del plan. Los del pago anual aparecen con candado en mensual y se "encienden"
 * con una animación al cambiar a anual.
 */
export default function BenefitList({ benefits, title = pricing.benefitsTitle, onDark = false }: BenefitListProps) {
  return (
    <div className="flex flex-col gap-2.5">
      <p className={`text-[0.75rem] font-bold tracking-[0.12em] uppercase ${onDark ? 'text-muted-on-dark' : 'text-muted'}`}>{title}</p>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {benefits.map((b) => (
          <li
            key={`${b.id}-${b.unlocked}`}
            className={`flex items-start gap-2.5 text-[0.9rem] leading-snug ${b.unlocked ? 'animate-[fade-in_400ms_ease-out_both]' : 'opacity-55'}`}
          >
            <span
              aria-hidden="true"
              className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[0.7rem] font-bold ${b.unlocked ? 'bg-success text-white' : onDark ? 'bg-line-dark text-muted-on-dark' : 'bg-line text-muted'}`}
            >
              {b.unlocked ? '✓' : '🔒'}
            </span>
            <span>
              {b.label}
              {!b.unlocked && (
                <span className={`ml-1.5 text-[0.75rem] font-semibold ${onDark ? 'text-blue-soft' : 'text-blue-strong'}`}>· {pricing.lockedHint}</span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
