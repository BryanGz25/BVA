import { ChangeDetectionStrategy, Component, computed, output } from '@angular/core'
import { AdminCard, AdminTable, StatTiles } from './admin-card'
import { OverviewAttention } from './overview-attention'
import { OverviewMoney } from './overview-money'
import { PanelState } from '../panel/panel-state'
import { formatMoment } from './live-ui'
import { auditActionLabel } from '../../utils/auditActions'
import { useResource } from '../../hooks/useResource'
import { fetchDashboard } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'

/** Resumen con las cifras del servidor y los últimos movimientos de la bitácora. */
@Component({
  selector: 'bva-live-overview',
  imports: [AdminCard, AdminTable, StatTiles, OverviewAttention, OverviewMoney, PanelState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (d(); as data) {
      <div class="grid gap-6">
        <bva-overview-attention [data]="data" (opened)="opened.emit($event)" />
        <section [attr.aria-label]="text.groups.money" class="grid gap-3">
          <h2 class="text-xs font-semibold tracking-wide text-dim uppercase">{{ text.groups.money }}</h2>
          <bva-overview-money [agentsMonthly]="data.agentBilling?.monthlyRecurring ?? 0" />
        </section>
        <section [attr.aria-label]="text.groups.standing" class="grid gap-3">
          <h2 class="text-xs font-semibold tracking-wide text-dim uppercase">{{ text.groups.standing }}</h2>
          <bva-stat-tiles [items]="standing()" />
        </section>
        <section [attr.aria-label]="text.groups.clients" class="grid gap-3">
          <h2 class="text-xs font-semibold tracking-wide text-dim uppercase">{{ text.groups.clients }}</h2>
          <bva-stat-tiles [items]="stats()" />
        </section>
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
        <bva-panel-state [loading]="r.loading()" [error]="r.error()" [empty]="false" emptyText="" (retry)="r.reload()" />
      </bva-admin-card>
    }
  `,
})
export class LiveOverview {
  readonly opened = output<{ tab: string; filter?: string }>()
  protected readonly text = adminLive.overview
  protected readonly head = [...adminLive.audit.head]
  protected readonly moment = formatMoment
  protected readonly actionLabel = auditActionLabel
  protected readonly r = useResource(fetchDashboard)
  protected readonly d = computed(() => (this.r.loading() || this.r.error() ? null : this.r.data()))

  protected readonly standing = computed(() => {
    const data = this.d()
    if (!data) return []
    const s = data.planStanding
    const a = data.agentBilling
    return [
      { label: this.text.upToDate, value: String(s?.upToDate ?? 0) },
      { label: this.text.inGrace, value: String(s?.grace ?? data.attention.graceSubscriptions) },
      { label: this.text.expired, value: String(s?.expired ?? data.attention.expiredSubscriptions) },
      { label: this.text.agentsActive, value: String(a?.active ?? 0) },
    ]
  })
  protected readonly stats = computed(() => {
    const data = this.d()
    if (!data) return []
    return [
      { label: this.text.tenants, value: String(data.tenants.total) },
      { label: this.text.active, value: String(data.tenants.byStatus.active ?? 0) },
      { label: this.text.trial, value: String(data.tenants.byStatus.trial ?? 0) },
      { label: this.text.openRequests, value: String(data.requests.open) },
      { label: this.text.campaigns, value: String(data.campaigns.active) },
      { label: this.text.failed, value: String(data.security.failedLogins24h) },
    ]
  })
}
