import { modularPlan } from '../../content/es'
import { formatColones } from '../../utils/modularPlan'

type MonthlyTotalProps = { total: number; count: number; tone?: 'light' | 'dark' }

const { guide } = modularPlan

/**
 * Mensualidad del plan. El monto se anuncia al cambiar (aria-live) y hace una pequeña
 * animación cada vez que sube o baja, para que se note el efecto de cada módulo.
 */
export default function MonthlyTotal({ total, count, tone = 'dark' }: MonthlyTotalProps) {
  const dark = tone === 'dark'
  return (
    <div className={`flex flex-wrap items-end justify-between gap-x-4 gap-y-2 rounded-md p-4 ${dark ? 'bg-ink text-white' : 'border border-line bg-white text-ink'}`}>
      <div className="flex flex-col">
        <span className={`text-[0.75rem] font-semibold tracking-[0.12em] uppercase ${dark ? 'text-muted-on-dark' : 'text-muted'}`}>
          {guide.monthly}
        </span>
        <span className={`text-[0.8rem] ${dark ? 'text-muted-on-dark' : 'text-muted'}`}>{guide.modulesCount(count)}</span>
      </div>
      <p aria-live="polite" className="m-0 flex items-baseline gap-1.5 whitespace-nowrap">
        <span key={total} className="inline-block font-display text-[clamp(1.35rem,5vw,1.6rem)] leading-none font-extrabold animate-tick">
          {formatColones(total)}
        </span>
        <span className={`text-[0.85rem] ${dark ? 'text-muted-on-dark' : 'text-muted'}`}>{guide.perMonth}</span>
      </p>
    </div>
  )
}
