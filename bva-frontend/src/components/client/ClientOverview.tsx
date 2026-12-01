import { client } from '../../content/es'
import type { ClientPanelApi, ClientTab } from '../../hooks/useClientPanel'
import type { ClientOverview as Overview } from '../../services/clientService'
import { kpiTiles, moduleName } from '../../utils/clientKpis'

type Props = { overview: Overview; onOpen: ClientPanelApi['setTab'] }

/** Resumen: una tarjeta por módulo habilitado con sus cifras clave y acceso al detalle. */
export default function ClientOverview({ overview, onOpen }: Props) {
  const { modules, summary, user } = overview
  return (
    <div className="grid gap-6">
      <div>
        <h2 className="font-display text-2xl font-semibold">
          {client.overview.greeting(user.fullName)}
        </h2>
        <p className="mt-1 text-sm text-dim">{client.overview.lead}</p>
      </div>

      {modules.length === 0 ? (
        <p className="rounded-lg border border-edge bg-surface p-6 text-sm text-dim">
          {client.overview.none}
        </p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {modules.map((key) => (
            <li key={key}>
              <button
                type="button"
                onClick={() => onOpen(key as ClientTab)}
                className="group flex h-full w-full cursor-pointer flex-col rounded-lg border border-edge bg-surface p-5 text-left shadow-sm transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-accent hover:shadow-md"
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="font-display text-lg font-semibold">{moduleName(key)}</span>
                  <span className="text-xs font-semibold text-dim transition-colors group-hover:text-fg">
                    {client.overview.open} →
                  </span>
                </span>
                <span className="mt-4 grid grid-cols-2 gap-3">
                  {kpiTiles(key, summary[key] ?? {}).map((k) => (
                    <span key={k.label} className="rounded-md bg-subtle px-3 py-2.5">
                      <span className="block text-xs text-dim">{k.label}</span>
                      <span className="mt-0.5 block font-display text-xl font-semibold">
                        {k.value}
                      </span>
                    </span>
                  ))}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
