import { shares } from '../../utils/charts'

/** Colores por orden fijo; los estados (bien, aviso, mal) tienen los suyos y nunca son una serie. */
const SERIES = ['bg-series-1', 'bg-series-2', 'bg-series-3', 'bg-series-4', 'bg-series-5'] as const
const TONES = { good: 'bg-chart-good', warn: 'bg-chart-warn', bad: 'bg-chart-bad', none: 'bg-dim/40' } as const

export type ShareItem = { id: string; label: string; value: number; tone?: keyof typeof TONES }

type Props = {
  title: string
  items: readonly ShareItem[]
  formatValue?: (value: number) => string
  /** Texto si el total es 0. */
  empty: string
}

const plain = (value: number) => Math.round(value).toLocaleString('es-CR')

/**
 * De qué se compone un total (estados, planes, rubros): una barra dividida en partes con una
 * leyenda que dice la cifra y el porcentaje de cada una (el color nunca va solo). Máximo 5 partes
 * de color; el resto debería agruparse en «Otros» antes de llegar aquí.
 */
export default function ShareBar({ title, items, formatValue = plain, empty }: Props) {
  const parts = items.slice(0, 6)
  const percents = shares(parts.map((p) => p.value))
  const total = parts.reduce((sum, p) => sum + Math.max(0, p.value), 0)
  const color = (item: ShareItem, i: number) => (item.tone ? TONES[item.tone] : (SERIES[i] ?? TONES.none))
  return (
    <section aria-label={title} className="grid content-start gap-3">
      <h3 className="m-0 text-sm font-semibold">{title}</h3>
      {total === 0 ? (
        <p className="m-0 text-sm text-dim">{empty}</p>
      ) : (
        <>
          <div aria-hidden="true" className="flex h-3 gap-0.5 overflow-hidden rounded-full">
            {parts.map((item, i) =>
              percents[i]! > 0 ? (
                <span key={item.id} title={`${item.label}: ${formatValue(item.value)} (${percents[i]} %)`} className={`h-full first:rounded-l-full last:rounded-r-full ${color(item, i)}`} style={{ flexGrow: item.value, flexBasis: 0 }} />
              ) : null,
            )}
          </div>
          <ul className="m-0 grid list-none gap-1.5 p-0 text-sm">
            {parts.map((item, i) => (
              <li key={item.id} className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2">
                  <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-sm ${color(item, i)}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="shrink-0 tabular-nums">
                  <span className="font-semibold">{formatValue(item.value)}</span>
                  <span className="text-dim"> · {percents[i]} %</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
