import { useChartHover } from '../../hooks/useChartHover'
import { donutArcs, shares } from '../../utils/charts'
import type { ShareItem } from './ShareBar'

/** Colores por orden fijo; los estados (bien, aviso, mal) usan los suyos, nunca uno de serie. */
const STROKE = ['stroke-series-1', 'stroke-series-2', 'stroke-series-3', 'stroke-series-4', 'stroke-series-5'] as const
const STROKE_TONE = { good: 'stroke-chart-good', warn: 'stroke-chart-warn', bad: 'stroke-chart-bad', none: 'stroke-dim/40' } as const
const DOT = ['bg-series-1', 'bg-series-2', 'bg-series-3', 'bg-series-4', 'bg-series-5'] as const
const DOT_TONE = { good: 'bg-chart-good', warn: 'bg-chart-warn', bad: 'bg-chart-bad', none: 'bg-dim/40' } as const

type Props = {
  title: string
  items: readonly ShareItem[]
  /** Qué se cuenta, bajo el total del centro («empresas», «tickets»…). */
  unit: string
  formatValue?: (value: number) => string
  /** Texto si el total es 0. */
  empty: string
}

const plain = (value: number) => Math.round(value).toLocaleString('es-CR')

/**
 * Dona: de qué se compone un total, con el total en el centro. Al pasar el cursor (o con las
 * flechas) por una parte, el centro dice su cifra y su porcentaje. La leyenda siempre muestra cifra
 * y porcentaje de cada parte, así el color nunca es la única pista. Máximo 6 partes.
 */
export default function DonutChart({ title, items, unit, formatValue = plain, empty }: Props) {
  const parts = items.slice(0, 6)
  const hover = useChartHover(parts.length)
  const percents = shares(parts.map((p) => p.value))
  const total = parts.reduce((sum, p) => sum + Math.max(0, p.value), 0)
  const arcs = donutArcs(parts.map((p) => p.value))
  const stroke = (item: ShareItem, i: number) => (item.tone ? STROKE_TONE[item.tone] : (STROKE[i] ?? STROKE_TONE.none))
  const dot = (item: ShareItem, i: number) => (item.tone ? DOT_TONE[item.tone] : (DOT[i] ?? DOT_TONE.none))
  const active = hover.active === null ? null : parts[hover.active]
  return (
    <section aria-label={title} className="grid content-start gap-4">
      <h3 className="m-0 text-sm font-semibold">{title}</h3>
      {total === 0 ? (
        <div className="grid items-center gap-5 sm:grid-cols-[auto_minmax(0,1fr)]">
          <div aria-hidden="true" className="relative mx-auto size-32">
            <svg viewBox="0 0 100 100" className="size-full">
              <circle cx="50" cy="50" r="40" className="fill-none stroke-subtle" strokeWidth="14" strokeDasharray="4 3" />
            </svg>
            <div className="absolute inset-0 grid place-content-center text-center">
              <span className="font-display text-xl font-semibold text-dim tabular-nums">0</span>
              <span className="text-xs leading-tight text-dim">{unit}</span>
            </div>
          </div>
          <p className="m-0 text-sm text-dim">{empty}</p>
        </div>
      ) : (
        <div className="grid items-center gap-5 sm:grid-cols-[auto_minmax(0,1fr)]">
          <div
            role="img"
            tabIndex={0}
            aria-label={`${title}: ${parts.map((p, i) => `${p.label} ${formatValue(p.value)} (${percents[i]} %)`).join(', ')}`}
            onKeyDown={hover.onKeyDown}
            onBlur={hover.clear}
            onMouseLeave={hover.clear}
            className="relative mx-auto size-40 rounded-full outline-offset-4 focus-visible:outline-2 focus-visible:outline-blue"
          >
            <svg aria-hidden="true" viewBox="0 0 100 100" className="size-full -rotate-90">
              <circle cx="50" cy="50" r="40" className="fill-none stroke-subtle" strokeWidth="14" />
              {arcs.map((arc, i) =>
                arc ? (
                  <circle
                    key={parts[i]!.id}
                    cx="50"
                    cy="50"
                    r="40"
                    strokeWidth={hover.active === i ? 17 : 14}
                    strokeDasharray={arc.dash}
                    strokeDashoffset={arc.offset}
                    onMouseEnter={() => hover.setActive(i)}
                    className={`fill-none transition-[stroke-width,opacity] duration-200 ${stroke(parts[i]!, i)} ${hover.active !== null && hover.active !== i ? 'opacity-40' : ''}`}
                  />
                ) : null,
              )}
            </svg>
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-content-center px-6 text-center">
              <span className="font-display text-2xl font-semibold tabular-nums">{formatValue(active ? active.value : total)}</span>
              <span className="text-xs leading-tight text-dim">{active ? `${active.label} · ${percents[hover.active!]} %` : unit}</span>
            </div>
          </div>
          <ul className="m-0 grid list-none gap-1.5 p-0 text-sm">
            {parts.map((item, i) => (
              <li
                key={item.id}
                onMouseEnter={() => hover.setActive(i)}
                onMouseLeave={hover.clear}
                className={`flex items-center justify-between gap-3 rounded-md px-2 py-1 transition-colors ${hover.active === i ? 'bg-subtle' : ''}`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${dot(item, i)}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="shrink-0 tabular-nums">
                  <span className="font-semibold">{formatValue(item.value)}</span>
                  <span className="text-dim"> · {percents[i]} %</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
