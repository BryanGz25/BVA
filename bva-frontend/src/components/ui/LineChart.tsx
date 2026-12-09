import { useChartHover } from '../../hooks/useChartHover'
import { areaPath, linePath, niceMax, ticks, xPercent, yPercent } from '../../utils/charts'

/** Colores de las series en su orden fijo (la serie 1 siempre es azul, la 2 naranja, la 3 verde agua). */
const STROKE = ['stroke-series-1', 'stroke-series-2', 'stroke-series-3'] as const
const DOT = ['bg-series-1', 'bg-series-2', 'bg-series-3'] as const

export type LineSeries = { id: string; name: string; values: readonly number[] }

type Props = {
  title: string
  /** Clave de cada punto del eje horizontal (día o mes). */
  labels: readonly string[]
  /** Hasta 3 series; más se vuelven ilegibles (mejor otro gráfico). */
  series: readonly LineSeries[]
  /** Encabezado de la primera columna de la tabla para lectores de pantalla («Día», «Mes»). */
  xLabel: string
  formatLabel?: (key: string) => string
  formatValue?: (value: number) => string
  /** Texto si no hay datos. */
  empty?: string
}

const plain = (value: number) => Math.round(value).toLocaleString('es-CR')
/** Las marcas del eje van cortas («1,5 mil») para que quepan; la cifra exacta está en la tarjeta. */
const TICK = new Intl.NumberFormat('es-CR', { notation: 'compact', maximumFractionDigits: 1 })

/**
 * Línea en el tiempo con detalle al pasar el cursor (o con las flechas del teclado): una línea
 * vertical marca el punto y una tarjeta muestra la cifra de cada serie. Con una serie se rellena el
 * área; con dos o tres hay leyenda. La tabla oculta da los mismos datos a los lectores de pantalla.
 */
export default function LineChart({ title, labels, series, xLabel, formatLabel = (k) => k, formatValue = plain, empty }: Props) {
  const hover = useChartHover(labels.length)
  const lines = series.slice(0, 3)
  const max = niceMax(Math.max(0, ...lines.flatMap((s) => s.values)))
  const single = lines.length === 1
  const hasData = labels.length > 0 && lines.some((s) => s.values.some((v) => v > 0))
  const active = hover.active
  const tipLeft = active === null ? 0 : xPercent(active, labels.length)
  return (
    <figure className="m-0 grid gap-3">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm font-semibold">{title}</span>
        {!single && (
          <span aria-hidden="true" className="flex flex-wrap gap-3 text-xs text-dim">
            {lines.map((s, i) => (
              <span key={s.id} className="flex items-center gap-1.5">
                <span className={`h-0.5 w-4 rounded-full ${DOT[i]}`} />
                {s.name}
              </span>
            ))}
          </span>
        )}
      </figcaption>
      {!hasData && empty ? (
        <p className="m-0 rounded-md border border-dashed border-edge p-6 text-center text-sm text-dim">{empty}</p>
      ) : (
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2">
          <div aria-hidden="true" className="relative h-44 w-10 text-right text-[0.7rem] text-dim tabular-nums">
            {ticks(max).map((t) => (
              <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: `${yPercent(t, max)}%` }}>{TICK.format(t)}</span>
            ))}
          </div>
          <div
            role="img"
            tabIndex={0}
            aria-label={title}
            onKeyDown={hover.onKeyDown}
            onBlur={hover.clear}
            onMouseLeave={hover.clear}
            className="relative h-44 rounded-sm outline-offset-4 focus-visible:outline-2 focus-visible:outline-blue"
          >
            {ticks(max).map((t) => (
              <span key={t} aria-hidden="true" className="absolute inset-x-0 border-t border-chart-grid" style={{ top: `${yPercent(t, max)}%` }} />
            ))}
            <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
              {single && <path d={areaPath(lines[0]!.values, max)} className="fill-series-1/12 stroke-none" />}
              {lines.map((s, i) => (
                <path key={s.id} d={linePath(s.values, max)} vectorEffect="non-scaling-stroke" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" className={`fill-none ${STROKE[i]}`} />
              ))}
            </svg>
            {/* Zonas para el cursor: más anchas que la línea, una por punto. */}
            <ol aria-hidden="true" className="absolute inset-0 m-0 flex list-none p-0">
              {labels.map((label, i) => (
                <li key={label} className="h-full flex-1" onMouseEnter={() => hover.setActive(i)} onTouchStart={() => hover.setActive(i)} />
              ))}
            </ol>
            {active !== null && (
              <>
                <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 border-l border-dim/60" style={{ left: `${tipLeft}%` }} />
                {lines.map((s, i) => (
                  <span
                    key={s.id}
                    aria-hidden="true"
                    className={`pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface ${DOT[i]}`}
                    style={{ left: `${tipLeft}%`, top: `${yPercent(s.values[active] ?? 0, max)}%` }}
                  />
                ))}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-0 z-10 grid min-w-32 gap-1 rounded-md border border-edge bg-surface px-3 py-2 text-xs shadow-lg ${tipLeft > 60 ? '-translate-x-[calc(100%+0.75rem)]' : 'translate-x-3'}`}
                  style={{ left: `${tipLeft}%` }}
                >
                  <span className="font-semibold">{formatLabel(labels[active]!)}</span>
                  {lines.map((s, i) => (
                    <span key={s.id} className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-1.5 text-dim">
                        <span className={`size-2 rounded-full ${DOT[i]}`} />
                        {s.name}
                      </span>
                      <span className="font-semibold tabular-nums">{formatValue(s.values[active] ?? 0)}</span>
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
          <span />
          {labels.length > 0 && (
            <div aria-hidden="true" className="mt-1 flex justify-between text-xs text-dim">
              <span>{formatLabel(labels[0]!)}</span>
              {labels.length > 2 && <span>{formatLabel(labels[Math.floor((labels.length - 1) / 2)]!)}</span>}
              <span>{formatLabel(labels.at(-1)!)}</span>
            </div>
          )}
        </div>
      )}
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">{xLabel}</th>
            {lines.map((s) => <th key={s.id} scope="col">{s.name}</th>)}
          </tr>
        </thead>
        <tbody>
          {labels.map((label, i) => (
            <tr key={label}>
              <td>{formatLabel(label)}</td>
              {lines.map((s) => <td key={s.id}>{formatValue(s.values[i] ?? 0)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
