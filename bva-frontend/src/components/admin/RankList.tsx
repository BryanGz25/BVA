import { count } from '../../utils/adminMetrics'

type Props = { title: string; empty: string; items: readonly { label: string; value: number }[] }

/** Lista ordenada (páginas, sitios, agentes) con una barra fina proporcional a la mayor. */
export default function RankList({ title, empty, items }: Props) {
  const max = Math.max(1, ...items.map((i) => i.value))
  return (
    <section aria-label={title} className="grid content-start gap-3">
      <h3 className="text-sm font-semibold">{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-dim">{empty}</p>
      ) : (
        <ol className="m-0 grid list-none gap-2.5 p-0">
          {items.map((item) => (
            <li key={item.label} className="grid gap-1">
              <span className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">{item.label}</span>
                <span className="font-semibold tabular-nums">{count(item.value)}</span>
              </span>
              <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-subtle">
                <span className="block h-full rounded-full bg-accent/80" style={{ width: `${Math.round((item.value / max) * 100)}%` }} />
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
