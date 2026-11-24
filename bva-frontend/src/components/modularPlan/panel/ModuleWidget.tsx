import { memo } from 'react'
import { modularPlan } from '../../../content/es'

type ModuleWidgetProps = {
  id: string
  name: string
  metric: { label: string; value: string }
  sample: readonly string[]
  /** Recién activado: se resalta un momento. */
  fresh?: boolean
  muted?: boolean
}

/** Tarjeta de un módulo dentro del panel de ejemplo: una cifra clave y tres movimientos recientes. */
function ModuleWidgetBase({ id, name, metric, sample, fresh = false, muted = false }: ModuleWidgetProps) {
  return (
    <article
      data-zone={id}
      className={`relative flex flex-col gap-3 rounded-md border bg-white p-4 animate-[rise_480ms_var(--ease-brand)_both] transition-[border-color,box-shadow] duration-[520ms] ease-brand ${fresh ? 'border-blue shadow-[0_0_0_4px_rgba(47,91,255,0.18)]' : 'border-line'}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="m-0 font-semibold text-ink">{name}</p>
        {fresh && (
          <span className="shrink-0 rounded-full bg-blue px-2 py-0.5 text-[0.6rem] font-bold tracking-[0.08em] text-white uppercase animate-[fade-in_200ms_ease-out_both]">
            {modularPlan.panel.justOn}
          </span>
        )}
      </div>
      <div className="flex flex-col">
        <span className={`font-display text-[1.5rem] leading-none font-extrabold ${muted ? 'text-muted' : 'text-ink'}`}>{metric.value}</span>
        <span className="text-[0.75rem] text-muted">{metric.label}</span>
      </div>
      <ul className="m-0 flex list-none flex-col gap-1.5 border-t border-line p-0 pt-3">
        {sample.map((row) => (
          <li key={row} className="flex items-center gap-2 text-[0.8rem] text-muted">
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-blue" />
            <span className="truncate">{row}</span>
          </li>
        ))}
      </ul>
    </article>
  )
}

const ModuleWidget = memo(ModuleWidgetBase)
export default ModuleWidget
