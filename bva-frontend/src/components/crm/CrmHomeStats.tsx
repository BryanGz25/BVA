import AdminCard from '../admin/AdminCard'
import PanelState from '../panel/PanelState'
import TenantCharts from './TenantCharts'
import { statTiles, useTenantStats, weekBars } from '../../hooks/useTenantStats'
import { crm } from '../../content/es'

const { stats: text } = crm

/** Indicadores del inicio: una tarjeta por cifra y las solicitudes de las últimas semanas. */
export default function CrmHomeStats() {
  const { data, loading, error, reload } = useTenantStats()
  return (
    <>
      <AdminCard title={text.title}>
        <PanelState loading={loading} error={error} empty={false} emptyText="" onRetry={reload} />
        {data && !error && (
          <div className="grid gap-5">
            <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 xl:grid-cols-4">
              {statTiles(data).map((tile) => (
                <li key={tile.label} className="rounded-md bg-subtle p-3">
                  <p className="text-xs text-dim">{tile.label}</p>
                  <p className="mt-1 font-display text-xl font-semibold wrap-break-word">
                    {tile.value}
                  </p>
                </li>
              ))}
            </ul>
            <figure className="m-0">
              <figcaption className="text-sm font-semibold">{text.weeks}</figcaption>
              <ul className="m-0 mt-2 flex h-24 list-none items-end gap-1.5 p-0">
                {weekBars(data.requests.weeks).map((week) => (
                  <li
                    key={week.from}
                    title={week.label}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                  >
                    <span aria-hidden="true" className="text-xs text-dim">
                      {week.count}
                    </span>
                    <span
                      aria-hidden="true"
                      className="min-h-0.5 w-full rounded-t-sm bg-blue"
                      style={{ height: `${week.height * 0.7}%` }}
                    />
                    <span className="sr-only">{week.label}</span>
                  </li>
                ))}
              </ul>
            </figure>
          </div>
        )}
      </AdminCard>
      {data && !error && <TenantCharts stats={data} />}
    </>
  )
}
