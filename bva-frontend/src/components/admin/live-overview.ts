import { ChangeDetectionStrategy, Component, computed, output } from '@angular/core'
import { AdminCard, AdminTable, StatTiles } from './admin-card'
import { OverviewAttention } from './overview-attention'
import { OverviewGroup } from './overview-group'
import { OverviewMetrics } from './overview-metrics'
import { OverviewMoney } from './overview-money'
import { OverviewWelcome } from './overview-welcome'
import { DonutChart } from '../ui/donut-chart'
import type { ShareItem } from '../ui/share-bar'
import { PanelState } from '../panel/panel-state'
import { formatMoment } from './live-ui'
import { auditActionLabel } from '../../utils/auditActions'
import { useResource } from '../../hooks/useResource'
import { fetchDashboard } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'

const { overview: text, tenantStatus } = adminLive

/** Resumen: saludo y accesos, lo que pide atención, dinero, métricas, clientes y últimos movimientos. */
@Component({
  selector: 'bva-live-overview',
  imports: [
    AdminCard, AdminTable, StatTiles, OverviewAttention, OverviewGroup, OverviewMetrics, OverviewMoney, OverviewWelcome, DonutChart, PanelState,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (d(); as data) {
      <div class="grid gap-6">
        <bva-overview-welcome (opened)="opened.emit({ tab: $event })" />
        <bva-overview-attention [data]="data" (opened)="opened.emit($event)" />
        <bva-overview-group [title]="text.groups.money">
          <bva-overview-money [agentsMonthly]="data.agentBilling?.monthlyRecurring ?? 0" />
        </bva-overview-group>
        <bva-overview-metrics />
        <bva-overview-group [title]="text.groups.standing">
          <bva-stat-tiles [items]="standing()" />
        </bva-overview-group>
        <bva-overview-group [title]="text.groups.clients">
          <bva-stat-tiles [items]="stats()" />
          <div class="grid gap-8 rounded-xl border border-edge bg-surface p-5 shadow-sm transition-colors duration-300 md:grid-cols-2">
            <bva-donut-chart [title]="text.donuts.byStatus" [unit]="text.donuts.companies" [empty]="text.donuts.noCompanies" [items]="byStatus()" />
            <bva-donut-chart [title]="text.donuts.standing" [unit]="text.donuts.plans" [empty]="text.donuts.noPlans" [items]="byStanding()" />
          </div>
        </bva-overview-group>
        <bva-admin-card [title]="text.recent">
          <bva-admin-table [head]="head" [rows]="data.recentActivity">
            <ng-template let-a>
              <td>{{ moment(a.createdAt) }}</td>
              <td>{{ a.actorLabel ?? a.actorKind }}</td>
              <td>{{ actionLabel(a.action) }}</td>
              <td>{{ a.tenantName ?? a.tenantId ?? '—' }}</td>
              <td>{{ a.ip ?? '—' }}</td>
            </ng-template>
          </bva-admin-table>
        </bva-admin-card>
      </div>
    } @else {
      <bva-admin-card [title]="text.title">
        <bva-panel-state [loading]="r.loading()" [error]="r.error()" (retry)="r.reload()" />
      </bva-admin-card>
    }
  `,
})
export class LiveOverview {
  readonly opened = output<{ tab: string; filter?: string }>()
  protected readonly text = text
  protected readonly head = [...adminLive.audit.head]
  protected readonly moment = formatMoment
  protected readonly actionLabel = auditActionLabel
  protected readonly r = useResource(fetchDashboard)
  protected readonly d = computed(() => (this.r.loading() || this.r.error() ? null : this.r.data()))

  /** Al día, en gracia, vencidas y agentes activos. */
  private readonly standingValues = computed(() => {
    const data = this.d()
    if (!data) return [0, 0, 0, 0] as const
    const s = data.planStanding
    return [s?.upToDate ?? 0, s?.grace ?? data.attention.graceSubscriptions, s?.expired ?? data.attention.expiredSubscriptions, data.agentBilling?.active ?? 0] as const
  })
  protected readonly standing = computed(() => {
    const [upToDate, grace, expired, agents] = this.standingValues()
    return [
      { label: text.upToDate, value: String(upToDate) },
      { label: text.inGrace, value: String(grace) },
      { label: text.expired, value: String(expired) },
      { label: text.agentsActive, value: String(agents) },
    ]
  })
  protected readonly byStanding = computed((): ShareItem[] => {
    const [upToDate, grace, expired] = this.standingValues()
    return [
      { id: 'ok', label: text.upToDate, value: upToDate, tone: 'good' },
      { id: 'grace', label: text.inGrace, value: grace, tone: 'warn' },
      { id: 'expired', label: text.expired, value: expired, tone: 'bad' },
    ]
  })
  protected readonly byStatus = computed((): ShareItem[] => {
    const by = this.d()?.tenants.byStatus ?? {}
    return [
      { id: 'active', label: tenantStatus.active, value: by.active ?? 0, tone: 'good' },
      { id: 'trial', label: tenantStatus.trial, value: by.trial ?? 0 },
      { id: 'suspended', label: tenantStatus.suspended, value: by.suspended ?? 0, tone: 'warn' },
      { id: 'cancelled', label: tenantStatus.cancelled, value: by.cancelled ?? 0, tone: 'bad' },
    ]
  })
  protected readonly stats = computed(() => {
    const data = this.d()
    if (!data) return []
    return [
      { label: text.tenants, value: String(data.tenants.total) },
      { label: text.active, value: String(data.tenants.byStatus.active ?? 0) },
      { label: text.trial, value: String(data.tenants.byStatus.trial ?? 0) },
      { label: text.openRequests, value: String(data.requests.open) },
      { label: text.campaigns, value: String(data.campaigns.active) },
      { label: text.failed, value: String(data.security.failedLogins24h) },
    ]
  })
}
