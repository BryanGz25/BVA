import AdminCard, { StatTiles, Table } from '../admin/AdminCard'
import { client } from '../../content/es'
import type { ModuleKey } from '../../services/clientService'
import type { ClientPanelApi } from '../../hooks/useClientPanel'
import { kpiTiles } from '../../utils/clientKpis'
import { MODULE_TABLES, ROW_CELLS } from './clientTables'

type Props = { moduleKey: ModuleKey; api: ClientPanelApi }

/** Sección de un módulo: sus cifras clave arriba y sus tablas (paginadas) debajo. */
export default function ClientModule({ moduleKey, api }: Props) {
  const summary = api.overview?.summary[moduleKey]
  const section = api.section

  return (
    <div className="grid gap-6">
      {summary && <StatTiles items={kpiTiles(moduleKey, summary)} />}

      {(!section || section.status === 'loading') && (
        <div className="grid gap-3" aria-busy="true" aria-label={client.loading}>
          <div className="skeleton h-12 opacity-60" />
          <div className="skeleton h-64 opacity-40" />
        </div>
      )}

      {section?.status === 'error' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-edge bg-surface p-5 text-sm">
          <p className="text-dim">{client.loadError}</p>
          <button
            type="button"
            onClick={api.retry}
            className="min-h-9 cursor-pointer rounded-md border border-edge px-3 font-semibold hover:bg-subtle"
          >
            {client.retry}
          </button>
        </div>
      )}

      {section?.status === 'ok' &&
        MODULE_TABLES[moduleKey].map((key) => {
          const rows = section.data?.[key] ?? []
          const text = client.tables[key]
          return (
            <AdminCard key={key} title={text.title}>
              {rows.length ? (
                <Table head={[...text.head]} rows={rows.map(ROW_CELLS[key])} />
              ) : (
                <p className="rounded-md bg-subtle p-6 text-center text-sm text-dim">
                  {client.empty}
                </p>
              )}
            </AdminCard>
          )
        })}
    </div>
  )
}
