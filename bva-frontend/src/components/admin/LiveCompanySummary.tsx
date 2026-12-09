import AdminCard, { StatTiles, Table } from './AdminCard'
import MetricBars from './MetricBars'
import PanelState from '../panel/PanelState'
import { Pager, formatDay, formatMoment } from './LiveUi'
import { useTenantSummary } from '../../hooks/useAdminTenants'
import type { Id } from '../../services/adminTenantService'
import { auditActionLabel } from '../../utils/auditActions'
import { count } from '../../utils/adminMetrics'
import { money } from '../../utils/crm'
import { adminLive } from '../../content/es'

const { summary: text } = adminLive.detail
const { audit } = adminLive

/** Pestaña «Resumen»: cifras clave de la empresa, sus visitas por día y su historial. */
export default function LiveCompanySummary({ tenantId }: { tenantId: Id }) {
  const s = useTenantSummary(tenantId)
  const o = s.overview.data
  const logs = s.timeline.data?.items ?? []
  return (
    <div className="grid gap-6">
      {!o ? (
        <PanelState loading={s.overview.loading} error={s.overview.error} empty={false} emptyText="" onRetry={s.overview.reload} />
      ) : (
        <>
          <StatTiles
            items={[
              { label: text.people, value: count(o.people.active), hint: text.peopleHint(o.people.invited, o.people.disabled) },
              { label: text.lastLogin, value: o.lastLoginAt ? formatDay(o.lastLoginAt) : text.never, hint: text.sessions(o.openSessions) },
              { label: text.visits, value: count(o.visits.last30), hint: text.modules(o.modules) },
              { label: text.ai, value: count(o.ai.runs30), hint: text.tokens(count(o.ai.promptTokens30)) },
              { label: text.paid, value: money(o.billing.paidTotal), hint: text.pending(o.billing.pendingPayments) },
            ]}
          />
          <div className="rounded-xl border border-edge bg-surface p-5 shadow-sm transition-colors duration-300">
            <MetricBars title={text.chart} items={o.visits.byDay} />
          </div>
        </>
      )}
      <AdminCard title={text.timeline} lead={text.timelineLead}>
        <PanelState
          loading={s.timeline.loading && !s.timeline.data}
          error={s.timeline.error}
          empty={!s.timeline.loading && !s.timeline.error && logs.length === 0}
          emptyText={text.timelineEmpty}
          onRetry={s.timeline.reload}
        />
        {!s.timeline.error && logs.length > 0 && (
          <Table paginate={false}
            head={[audit.head[0], audit.head[1], audit.head[2]]}
            rows={logs.map((l) => [formatMoment(l.createdAt), l.actorLabel ?? l.actorKind, auditActionLabel(l.action)])}
          />
        )}
        <Pager page={s.page} pages={s.pages} onPage={s.setPage} />
      </AdminCard>
    </div>
  )
}
