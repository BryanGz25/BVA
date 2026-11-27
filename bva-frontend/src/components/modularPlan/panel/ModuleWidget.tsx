import { memo } from 'react'
import { modularPlan } from '../../../content/es'

type ModuleWidgetProps = {
  id: string
  name: string
  metricLabel: string
  metricValue: string
  rows: readonly string[]
  actionLabel: string
  onTry: (id: string) => void
  /** Ya se probó el máximo de veces. */
  maxed: boolean
  /** Recién activado: se resalta un momento. */
  fresh?: boolean
}

/**
 * Tarjeta de un módulo dentro del panel de ejemplo: cifra clave, últimos movimientos y un botón
 * para probarlo. Al usarlo, la cifra cambia y aparece un movimiento nuevo arriba.
 */
function ModuleWidgetBase({
  id,
  name,
  metricLabel,
  metricValue,
  rows,
  actionLabel,
  onTry,
  maxed,
  fresh = false,
}: ModuleWidgetProps) {
  return (
    <article
      data-zone={id}
      className={`relative flex flex-col gap-3 rounded-md border bg-(--panel-card) p-4 animate-[rise_480ms_var(--ease-brand)_both] transition-[border-color,box-shadow] duration-[520ms] ease-brand ${fresh ? 'border-(--pv-accent) shadow-[0_0_0_4px_color-mix(in_srgb,var(--pv-accent)_22%,transparent)]' : 'border-(--panel-line)'}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="m-0 font-semibold">{name}</p>
        {fresh && (
          <span className="shrink-0 rounded-full bg-(--pv-accent) px-2 py-0.5 text-[0.6rem] font-bold tracking-[0.08em] text-(--pv-on-accent) uppercase animate-[fade-in_200ms_ease-out_both]">
            {modularPlan.panel.justOn}
          </span>
        )}
      </div>
      <div className="flex flex-col">
        <span
          key={metricValue}
          className="inline-block font-display text-[1.5rem] leading-none font-extrabold animate-[rise_320ms_var(--ease-brand)_both]"
        >
          {metricValue}
        </span>
        <span className="text-[0.75rem] text-(--panel-muted)">{metricLabel}</span>
      </div>
      <ul className="m-0 flex list-none flex-col gap-1.5 border-t border-(--panel-line) p-0 pt-3">
        {rows.map((row, i) => (
          <li
            key={row}
            className={`flex items-center gap-2 text-[0.8rem] text-(--panel-muted) ${i === 0 ? 'animate-[fade-in_300ms_ease-out_both]' : ''}`}
          >
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-(--pv-accent)" />
            <span className="truncate">{row}</span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => onTry(id)}
        disabled={maxed}
        className="mt-auto min-h-9 cursor-pointer self-start rounded-full bg-(--pv-accent) px-3.5 text-[0.75rem] font-bold text-(--pv-on-accent) transition-[filter,transform] duration-[160ms] hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {actionLabel}
      </button>
    </article>
  )
}

const ModuleWidget = memo(ModuleWidgetBase)
export default ModuleWidget
