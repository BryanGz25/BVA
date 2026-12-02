import AdminCard, { Table } from './AdminCard'
import PanelState from '../panel/PanelState'
import { useAdminConsents } from '../../hooks/useAdminConsents'
import { adminLive } from '../../content/es'
export default function LiveConsents() {
  const a = useAdminConsents()
  const text = adminLive.consents
  return (
    <AdminCard title={text.title} lead={text.lead}>
      <PanelState
        loading={a.loading}
        error={a.error}
        empty={!a.totals.length}
        emptyText={text.empty}
        onRetry={a.reload}
      />
      {!a.loading && !a.error && a.totals.length > 0 && (
        <Table
          paginate={false}
          head={[...text.head]}
          rows={a.totals.map((row) => [
            row.document,
            row.accepted,
            row.rejected,
            row.accepted + row.rejected,
          ])}
        />
      )}
    </AdminCard>
  )
}
