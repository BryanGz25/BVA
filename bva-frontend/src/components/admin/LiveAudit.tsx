import { auditActionLabel } from '../../utils/auditActions'
import ExportButton from './ExportButton'
import AdminCard, { Badge, FilterChips, Table } from './AdminCard'
import PanelState from '../panel/PanelState'
import { INPUT, Pager, formatMoment } from './LiveUi'
import { useAdminAudit } from '../../hooks/useAdminSecurity'
import { adminLive } from '../../content/es'

const { audit: text } = adminLive

/** Bitácora de movimientos e historial de ingresos del servidor (solo lectura). */
export default function LiveAudit() {
  const a = useAdminAudit()
  const logs = a.logs.data?.items ?? []
  const logins = a.logins.data?.items ?? []
  const filters = [
    { id: 'all' as const, label: text.allLogins },
    { id: 'failed' as const, label: text.onlyFailed },
  ]
  return (
    <div className="grid gap-6">
      <AdminCard title={text.title} lead={text.lead} actions={<ExportButton kind="bitacora" />}>
        <input type="search" aria-label={text.filter} placeholder={text.filter} value={a.action} onChange={(e) => a.filterAction(e.target.value)} className={`${INPUT} mb-4 w-full max-w-sm`} />
        <PanelState loading={a.logs.loading && !a.logs.data} error={a.logs.error} empty={!a.logs.loading && !a.logs.error && logs.length === 0} emptyText={text.empty} onRetry={a.logs.reload} />
        {!a.logs.error && logs.length > 0 && (
          <Table paginate={false}
            head={[...text.head]}
            rows={logs.map((l) => [formatMoment(l.createdAt), l.actorLabel ?? l.actorKind, auditActionLabel(l.action), l.tenantName ?? l.tenantId ?? '—', l.ip ?? '—'])}
          />
        )}
        <Pager page={a.page} pages={a.pages} onPage={a.setPage} />
      </AdminCard>
      <AdminCard title={text.loginsTitle}>
        <div className="mb-4">
          <FilterChips options={filters} value={a.onlyFailed ? 'failed' : 'all'} onChange={(id) => a.filterFailed(id === 'failed')} label={text.loginsTitle} />
        </div>
        <PanelState loading={a.logins.loading && !a.logins.data} error={a.logins.error} empty={!a.logins.loading && !a.logins.error && logins.length === 0} emptyText={text.noLogins} onRetry={a.logins.reload} />
        {!a.logins.error && logins.length > 0 && (
          <Table paginate={false}
            head={[...text.loginsHead]}
            rows={logins.map((l) => [formatMoment(l.createdAt), l.identifier, <Badge key="r">{l.success ? text.ok : text.failed}</Badge>, l.ip])}
          />
        )}
        <Pager page={a.loginPage} pages={a.loginPages} onPage={a.setLoginPage} />
      </AdminCard>
    </div>
  )
}
