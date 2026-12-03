import AdminCard, { FilterChips, Table } from './AdminCard'
import LegalForm from './LegalForm'
import PanelState from '../panel/PanelState'
import { formatDay } from './LiveUi'
import { useAdminLegal } from '../../hooks/useAdminLegal'
import { LEGAL_KEYS } from '../../services/adminLegalService'
import { adminLive } from '../../content/es'

const text = adminLive.legal
const OPTIONS = LEGAL_KEYS.map((id) => ({ id, label: text.documents[id] }))

/** Textos legales: versión vigente, publicación de una nueva e historial. */
export default function LiveLegal() {
  const l = useAdminLegal()
  const row = l.loaded?.row
  return (
    <div className="grid gap-6">
      <AdminCard title={text.title} lead={text.lead}>
        <p role="note" className="mb-4 rounded-md border border-amber-500 bg-amber-500/10 p-3 text-sm">{text.siteWarning}</p>
        <FilterChips options={OPTIONS} value={l.key} onChange={l.choose} label={text.title} />
        <div className="mt-4">
          {!l.loaded ? (
            <PanelState loading={!l.current.error} error={l.current.error} empty={false} emptyText="" onRetry={l.current.reload} />
          ) : (
            <>
              <p className="mb-4 text-sm text-dim">
                {row ? text.current(row.version, formatDay(row.publishedAt)) : text.never}
              </p>
              <LegalForm key={l.key} l={l} />
            </>
          )}
        </div>
      </AdminCard>
      <AdminCard title={text.history}>
        <PanelState
          loading={l.history.loading && !l.history.data}
          error={l.history.error}
          empty={!l.history.loading && !l.history.error && l.versions.length === 0}
          emptyText={text.never}
          onRetry={l.history.reload}
        />
        {l.versions.length > 0 && (
          <Table head={[...text.historyHead]} rows={l.versions.map((v) => [v.version, v.title, formatDay(v.publishedAt)])} />
        )}
      </AdminCard>
    </div>
  )
}
