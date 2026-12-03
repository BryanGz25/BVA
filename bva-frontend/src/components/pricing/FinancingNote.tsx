import { CalendarClock } from 'lucide-react'
import Button from '../ui/Button'
import { PATHS } from '../../routing/paths'
import { financing } from '../../content/es'

/** Aviso de financiamiento: pago por meses según el proyecto y propuestas ajustadas al presupuesto. */
export default function FinancingNote() {
  return (
    <aside
      aria-labelledby="financiamiento-title"
      className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-lg border border-blue/30 bg-[rgba(47,91,255,0.05)] p-6"
    >
      <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-full bg-blue text-white">
        <CalendarClock className="size-6" />
      </span>
      <div className="flex min-w-60 flex-1 flex-col gap-1">
        <h3 id="financiamiento-title" className="text-[1.15rem]">{financing.title}</h3>
        <p className="text-muted">{financing.text}</p>
      </div>
      <Button to={PATHS.contact} variant="secondary">{financing.cta} →</Button>
    </aside>
  )
}
