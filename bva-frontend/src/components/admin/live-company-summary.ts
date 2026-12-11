import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminCard, AdminTable, StatTiles } from './admin-card'
import { MetricBars } from './metric-bars'
import { PanelState } from '../panel/panel-state'
import { Pager, formatDay, formatMoment } from './live-ui'
import { useTenantSummary } from '../../hooks/useAdminTenants'
import type { Id } from '../../services/adminTenantService'
import { auditActionLabel } from '../../utils/auditActions'
import { count } from '../../utils/adminMetrics'
import { money } from '../../utils/crm'
import { adminLive } from '../../content/es'

const { summary: text } = adminLive.detail
const { audit } = adminLive

/** Pestaña «Resumen»: cifras clave de la empresa, sus visitas por día y su historial. */
@Component({
  selector: 'bva-live-company-summary',
  imports: [AdminCard, AdminTable, StatTiles, MetricBars, PanelState, Pager],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-6' },
  template: `
    @if (s.overview.data(); as o) {
      <bva-stat-tiles [items]="tiles()" />
      <div class="rounded-xl border border-edge bg-surface p-5 shadow-sm transition-colors duration-300">
        <bva-metric-bars [title]="text.chart" [items]="o.visits.byDay" />
      </div>
    } @else {
      <bva-panel-state [loading]="s.overview.loading()" [error]="s.overview.error()" (retry)="s.overview.reload()" />
    }
    <bva-admin-card [title]="text.timeline" [lead]="text.timelineLead">
      <bva-panel-state
        [loading]="s.timeline.loading() && !s.timeline.data()"
        [error]="s.timeline.error()"
        [empty]="!s.timeline.loading() && !s.timeline.error() && logs().length === 0"
        [emptyText]="text.timelineEmpty"
        (retry)="s.timeline.reload()"
      />
      @if (!s.timeline.error() && logs().length > 0) {
        <bva-admin-table [paginate]="false" [head]="head" [rows]="logs()">
          <ng-template let-l>
            <td>{{ moment(l.createdAt) }}</td>
            <td>{{ l.actorLabel ?? l.actorKind }}</td>
            <td>{{ action(l.action) }}</td>
          </ng-template>
        </bva-admin-table>
      }
      <bva-pager [page]="s.page()" [pages]="s.pages()" (changed)="s.page.set($event)" />
    </bva-admin-card>
  `,
})
export class LiveCompanySummary {
  readonly tenantId = input.required<Id>()
  protected readonly text = text
  protected readonly head = [audit.head[0], audit.head[1], audit.head[2]]
  protected readonly moment = formatMoment
  protected readonly action = auditActionLabel
  protected readonly s = useTenantSummary(() => this.tenantId())
  protected readonly logs = computed(() => this.s.timeline.data()?.items ?? [])
  protected readonly tiles = computed(() => {
    const o = this.s.overview.data()
    if (!o) return []
    return [
      { label: text.people, value: count(o.people.active), hint: text.peopleHint(o.people.invited, o.people.disabled) },
      { label: text.lastLogin, value: o.lastLoginAt ? formatDay(o.lastLoginAt) : text.never, hint: text.sessions(o.openSessions) },
      { label: text.visits, value: count(o.visits.last30), hint: text.modules(o.modules) },
      { label: text.ai, value: count(o.ai.runs30), hint: text.tokens(count(o.ai.promptTokens30)) },
      { label: text.paid, value: money(o.billing.paidTotal), hint: text.pending(o.billing.pendingPayments) },
    ]
  })
}
