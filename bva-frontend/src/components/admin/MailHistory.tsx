import AdminCard, { Badge, Table } from './AdminCard'
import PanelState from '../panel/PanelState'
import { formatMoment } from './LiveUi'
import type { AdminMailApi } from '../../hooks/useAdminMail'
import { adminLive } from '../../content/es'

const { mail: text } = adminLive

/** Últimos correos enviados desde el panel, con cuántos salieron y cuántos fallaron. */
export default function MailHistory({ history }: { history: AdminMailApi['history'] }) {
  const items = history.data?.items ?? []
  return (
    <AdminCard title={text.history}>
      <PanelState loading={history.loading && !history.data} error={history.error} empty={!history.loading && items.length === 0} emptyText={text.historyEmpty} onRetry={history.reload} />
      {items.length > 0 && (
        <Table
          paginate={false}
          head={[...text.historyHead]}
          rows={items.map((b) => [
            formatMoment(b.createdAt),
            <span key="s" className="font-semibold">{b.subject}</span>,
            text.purposes[b.purpose].split(' (')[0],
            String(b.recipients),
            <span key="r" className="flex flex-wrap items-center gap-2">
              <Badge>{text.statusLabel[b.status]}</Badge>
              <span className="text-xs text-dim">{text.result(b.sent, b.failed)}</span>
            </span>,
          ])}
        />
      )}
    </AdminCard>
  )
}
