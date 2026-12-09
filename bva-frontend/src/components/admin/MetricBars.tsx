import { barHeights, count, shortDay } from '../../utils/adminMetrics'
import { adminLive } from '../../content/es'

const { visits: text } = adminLive.metrics

type Props = { title: string; items: readonly { day: string; views: number }[] }

/**
 * Barras de una sola serie (visitas por día) en el color de acento. Cada barra muestra su cifra al
 * pasar el cursor o enfocarla; la tabla oculta da los mismos datos a los lectores de pantalla.
 */
export default function MetricBars({ title, items }: Props) {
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
                {text.chartLabel(shortDay(item.day), item.views)}
              </span>
            </li>
          ))}
        </ol>
      </div>
      {first && last && (
        <div aria-hidden="true" className="flex justify-between text-xs text-dim">
          <span>{shortDay(first.day)}</span>
          <span>{shortDay(last.day)}</span>
        </div>
      )}
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">{text.tableDay}</th>
            <th scope="col">{text.tableViews}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.day}>
              <td>{shortDay(item.day)}</td>
              <td>{count(item.views)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
