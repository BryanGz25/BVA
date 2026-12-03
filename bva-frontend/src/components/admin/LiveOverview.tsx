import type { ReactNode } from 'react'
import { auditActionLabel } from '../../utils/auditActions'
import AdminCard, { StatTiles, Table } from './AdminCard'
import OverviewAttention from './OverviewAttention'
import OverviewMoney from './OverviewMoney'
import PanelState from '../panel/PanelState'
import { formatMoment } from './LiveUi'
import { useResource } from '../../hooks/useResource'
import { fetchDashboard } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'

const { overview: text } = adminLive

/** Un bloque de cifras con su título: agrupa lo que se lee junto. */
function OverviewGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="grid gap-3">
      <h2 className="text-xs font-semibold tracking-wide text-dim uppercase">{title}</h2>
      {children}
    </section>
  )
}

/** Resumen con las cifras del servidor y los últimos movimientos de la bitácora. */
export default function LiveOverview({ onOpen }: { onOpen: (tab: string, filter?: string) => void }) {
  const { data, loading, error, reload } = useResource(fetchDashboard)
  if (loading || error || !data) {
    return (
      <AdminCard title={text.title}>
        <PanelState loading={loading} error={error} empty={false} emptyText="" onRetry={reload} />
      </AdminCard>
    )
  }
  const standing = data.planStanding
  const agents = data.agentBilling
  const standingTiles = [
    [text.upToDate, standing?.upToDate ?? 0],
    [text.inGrace, standing?.grace ?? data.attention.graceSubscriptions],
    [text.expired, standing?.expired ?? data.attention.expiredSubscriptions],
    [text.agentsActive, agents?.active ?? 0],
  ] as const
  const stats = [
    [text.tenants, data.tenants.total],
    [text.active, data.tenants.byStatus.active ?? 0],
    [text.trial, data.tenants.byStatus.trial ?? 0],
    [text.openRequests, data.requests.open],
    [text.campaigns, data.campaigns.active],
    [text.failed, data.security.failedLogins24h],
  ] as const
  return (
    <div className="grid gap-6">
      <OverviewAttention data={data} onOpen={onOpen} />
      <OverviewGroup title={text.groups.money}>
        <OverviewMoney agentsMonthly={agents?.monthlyRecurring ?? 0} />
      </OverviewGroup>
      <OverviewGroup title={text.groups.standing}>
        <StatTiles items={standingTiles.map(([label, value]) => ({ label, value: String(value) }))} />
      </OverviewGroup>
      <OverviewGroup title={text.groups.clients}>
        <StatTiles items={stats.map(([label, value]) => ({ label, value: String(value) }))} />
      </OverviewGroup>
      <AdminCard title={text.recent}>
        <Table
          head={[...adminLive.audit.head]}
          rows={data.recentActivity.map((a) => [
            formatMoment(a.createdAt),
            a.actorLabel ?? a.actorKind,
            auditActionLabel(a.action),
            a.tenantName ?? a.tenantId ?? '—',
            a.ip ?? '—',
          ])}
        />
      </AdminCard>
    </div>
  )
}
