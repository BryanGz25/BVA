import { barHeights, count, shortDay } from '../../utils/adminMetrics'
import { adminLive } from '../../content/es'

const { visits: text } = adminLive.metrics

type Props = {
  title: string
  items: readonly { day: string; views: number }[]
  /** Para otras series (p. ej. MRR por mes): etiqueta de cada barra, formato de la cifra y columnas. */
  formatLabel?: (key: string) => string
  formatValue?: (value: number) => string
  heads?: readonly [string, string]
}

/**
 * Barras de una sola serie (visitas por día) en el color de acento. Cada barra muestra su cifra al
 * pasar el cursor o enfocarla; la tabla oculta da los mismos datos a los lectores de pantalla.
 */
export default function MetricBars({ title, items, formatLabel = shortDay, formatValue, heads = [text.tableDay, text.tableViews] }: Props) {
  const tip = (key: string, value: number) => (formatValue ? `${formatLabel(key)}: ${formatValue(value)}` : text.chartLabel(formatLabel(key), value))
  const heights = barHeights(items.map((i) => i.views))
  const first = items[0]
  const last = items.at(-1)
  return (
    <figure className="m-0 grid gap-3">
      <figcaption className="text-sm font-semibold">{title}</figcaption>
      <div className="relative h-40 border-b border-edge">
        <ol aria-hidden="true" className="absolute inset-0 m-0 flex list-none items-end gap-0.5 p-0">
          {items.map((item, i) => (
            <li key={item.day} className="group relative flex h-full min-w-0 flex-1 items-end justify-center">
              <span
                className="block w-full max-w-4 rounded-t-sm bg-accent/85 transition-colors duration-200 group-hover:bg-accent"
                style={{ height: `${heights[i]}%` }}
              />
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-md border border-edge bg-surface px-2 py-1 text-xs font-semibold whitespace-nowrap text-fg shadow-lg group-hover:block">
                {tip(item.day, item.views)}
              </span>
            </li>
          ))}
        </ol>
      </div>
      {first && last && (
        <div aria-hidden="true" className="flex justify-between text-xs text-dim">
          <span>{formatLabel(first.day)}</span>
          <span>{formatLabel(last.day)}</span>
        </div>
      )}
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">{heads[0]}</th>
            <th scope="col">{heads[1]}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.day}>
              <td>{formatLabel(item.day)}</td>
              <td>{formatValue ? formatValue(item.views) : count(item.views)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
