import { auditActionLabel } from '../../utils/auditActions'
import AdminCard, { StatTiles, Table } from './AdminCard'
import OverviewAttention from './OverviewAttention'
import OverviewWelcome from './OverviewWelcome'
import OverviewMoney from './OverviewMoney'
import OverviewMetrics, { OverviewGroup } from './OverviewMetrics'
import PanelState from '../panel/PanelState'
import DonutChart from '../ui/DonutChart'
import { formatMoment } from './LiveUi'
import { useResource } from '../../hooks/useResource'
import { fetchDashboard } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'

const { overview: text, tenantStatus } = adminLive
const CARD = 'grid gap-8 rounded-xl border border-edge bg-surface p-5 shadow-sm transition-colors duration-300 md:grid-cols-2'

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
      <OverviewWelcome onOpen={onOpen} />
      <OverviewAttention data={data} onOpen={onOpen} />
      <OverviewGroup title={text.groups.money}>
        <OverviewMoney agentsMonthly={agents?.monthlyRecurring ?? 0} />
      </OverviewGroup>
      <OverviewMetrics />
      <OverviewGroup title={text.groups.standing}>
        <StatTiles items={standingTiles.map(([label, value]) => ({ label, value: String(value) }))} />
      </OverviewGroup>
      <OverviewGroup title={text.groups.clients}>
        <StatTiles items={stats.map(([label, value]) => ({ label, value: String(value) }))} />
        <div className={CARD}>
          <DonutChart
            title={text.donuts.byStatus}
            unit={text.donuts.companies}
            empty={text.donuts.noCompanies}
            items={[
              { id: 'active', label: tenantStatus.active, value: data.tenants.byStatus.active ?? 0, tone: 'good' },
              { id: 'trial', label: tenantStatus.trial, value: data.tenants.byStatus.trial ?? 0 },
              { id: 'suspended', label: tenantStatus.suspended, value: data.tenants.byStatus.suspended ?? 0, tone: 'warn' },
              { id: 'cancelled', label: tenantStatus.cancelled, value: data.tenants.byStatus.cancelled ?? 0, tone: 'bad' },
            ]}
          />
          <DonutChart
            title={text.donuts.standing}
            unit={text.donuts.plans}
            empty={text.donuts.noPlans}
            items={[
              { id: 'ok', label: text.upToDate, value: standingTiles[0][1], tone: 'good' },
              { id: 'grace', label: text.inGrace, value: standingTiles[1][1], tone: 'warn' },
              { id: 'expired', label: text.expired, value: standingTiles[2][1], tone: 'bad' },
            ]}
          />
        </div>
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
