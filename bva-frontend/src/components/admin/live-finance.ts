import { ChangeDetectionStrategy, Component, computed, output } from '@angular/core'
import { AdminCard, AdminTable, StatTiles } from './admin-card'
import { LineChart } from '../ui/line-chart'
import { ShareBar } from '../ui/share-bar'
import { PanelState } from '../panel/panel-state'
import { BTN_LINE, SelectField } from './live-ui'
import { useAdminFinance } from '../../hooks/useAdminOps'
import { formatMoney, monthLabel } from '../../utils/adminMetrics'
import type { Id } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'

const { finance: text, billing } = adminLive

/** Finanzas: MRR y su historia, altas y bajas por mes, y cuentas por cobrar por antigüedad. */
@Component({
  selector: 'bva-live-finance',
  imports: [AdminCard, AdminTable, StatTiles, LineChart, ShareBar, PanelState, SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-6' },
  template: `
    @if (f.current(); as c) {
      <bva-admin-card [title]="text.title" [lead]="text.lead">
        @if (f.currencies().length > 1) {
          <bva-select-field card-actions [label]="text.currency" [value]="f.currency()" (changed)="f.currency.set($event)">
            @for (code of f.currencies(); track code) {
              <option [value]="code">{{ code }}</option>
            }
          </bva-select-field>
        }
        <bva-stat-tiles [items]="tiles()" />
        <div class="mt-6">
          <bva-line-chart [title]="text.chart" [labels]="months()" [series]="mrrSeries()" [xLabel]="text.month" [formatLabel]="monthLabel" [formatValue]="money()" />
        </div>
      </bva-admin-card>
      <div class="grid gap-6 xl:grid-cols-2">
        <bva-admin-card [title]="text.agingTitle" [lead]="text.agingLead">
          <div class="mb-5">
            <bva-share-bar [title]="text.agingChart" [items]="aging()" [formatValue]="money()" [empty]="text.noOverdue" />
          </div>
          <bva-admin-table [paginate]="false" [head]="text.agingHead" [rows]="c.aging">
            <ng-template let-a>
              <td>{{ buckets[a.bucket] }}</td>
              <td>{{ a.count }}</td>
              <td>{{ money()(a.amount) }}</td>
            </ng-template>
          </bva-admin-table>
        </bva-admin-card>
        <bva-admin-card [title]="text.churnTitle">
          <div class="mb-5">
            <bva-line-chart [title]="text.churnChart" [labels]="months()" [series]="churnSeries()" [xLabel]="text.month" [formatLabel]="monthLabel" />
          </div>
          <bva-admin-table [paginate]="false" [head]="text.churnHead" [rows]="recent()">
            <ng-template let-h>
              <td>{{ monthLabel(h.month) }}</td>
              <td>{{ h.active }}</td>
              <td>{{ h.added }}</td>
              <td>{{ h.cancelled }}</td>
              <td>{{ h.churnPercent === null ? '—' : h.churnPercent + ' %' }}</td>
            </ng-template>
          </bva-admin-table>
        </bva-admin-card>
      </div>
      <bva-admin-card [title]="text.overdueTitle">
        @if (c.overdue.length === 0) {
          <p class="m-0 text-sm text-dim">{{ text.noOverdue }}</p>
        } @else {
          <bva-admin-table [paginate]="false" [head]="text.overdueHead" [rows]="c.overdue">
            <ng-template let-o>
              <td>{{ o.tenantName ?? o.tenantId }}</td>
              <td>{{ plans[o.plan] }}</td>
              <td>{{ o.days }}</td>
              <td>{{ money()(o.amount) }}</td>
              <td><button type="button" (click)="company.emit(o.tenantId)" [class]="line">{{ text.open }}</button></td>
            </ng-template>
          </bva-admin-table>
        }
      </bva-admin-card>
    } @else {
      <bva-admin-card [title]="text.title" [lead]="text.lead">
        <bva-panel-state [loading]="f.report.loading()" [error]="f.report.error()" [empty]="!f.report.loading() && !f.report.error()" [emptyText]="text.noOverdue" (retry)="f.report.reload()" />
      </bva-admin-card>
    }
  `,
})
export class LiveFinance {
  /** Abre la empresa (para ver sus cobros). */
  readonly company = output<Id>()
  protected readonly text = text
  protected readonly plans: Record<string, string> = billing.plans
  protected readonly buckets: Record<string, string> = text.buckets
  protected readonly line = BTN_LINE
  protected readonly monthLabel = monthLabel
  protected readonly f = useAdminFinance()
  protected readonly money = computed(() => {
    const currency = this.f.current()?.currency ?? 'CRC'
    return (value: string | number) => formatMoney(value, currency)
  })
  protected readonly months = computed(() => this.f.current()?.history.map((h) => h.month) ?? [])
  protected readonly recent = computed(() => this.f.current()?.history.slice(-6).reverse() ?? [])
  protected readonly mrrSeries = computed(() => [{ id: 'mrr', name: text.mrr, values: this.f.current()?.history.map((h) => Number(h.mrr)) ?? [] }])
  protected readonly churnSeries = computed(() => {
    const history = this.f.current()?.history ?? []
    return [
      { id: 'added', name: text.added, values: history.map((h) => h.added) },
      { id: 'cancelled', name: text.cancelled, values: history.map((h) => h.cancelled) },
    ]
  })
  protected readonly aging = computed(() =>
    (this.f.current()?.aging ?? []).map((a) => ({ id: a.bucket, label: text.buckets[a.bucket], value: Number(a.amount) })),
  )
  protected readonly tiles = computed(() => {
    const c = this.f.current()
    if (!c) return []
    const money = this.money()
    return [
      { label: text.mrr, value: money(c.mrr), hint: text.arr(money(c.arr)) },
      { label: text.arpa, value: money(c.arpa), hint: text.arpaHint },
      { label: text.receivable, value: money(c.receivable) },
      { label: text.pending, value: money(c.pendingPayments.total), hint: text.pendingHint(c.pendingPayments.count, c.pendingPayments.oldestDays) },
    ]
  })
}
