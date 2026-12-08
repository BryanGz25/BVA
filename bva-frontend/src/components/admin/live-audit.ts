import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { AdminCard, AdminTable, Badge } from './admin-card'
import { FilterChips } from '../ui/filter-chips'
import { PanelState } from '../panel/panel-state'
import { INPUT, Pager, formatMoment } from './live-ui'
import { auditActionLabel } from '../../utils/auditActions'
import { useAdminAudit } from '../../hooks/useAdminSecurity'
import { adminLive } from '../../content/es'

/** Bitácora de movimientos e historial de ingresos del servidor (solo lectura). */
@Component({
  selector: 'bva-live-audit',
  imports: [AdminCard, AdminTable, Badge, FilterChips, PanelState, Pager],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="grid gap-6">
      <bva-admin-card [title]="text.title" [lead]="text.lead">
        <input type="search" [attr.aria-label]="text.filter" [placeholder]="text.filter" [value]="a.action()" (input)="a.filterAction($any($event.target).value)" [class]="input + ' mb-4 w-full max-w-sm'" />
        <bva-panel-state [loading]="a.logs.loading() && !a.logs.data()" [error]="a.logs.error()" [empty]="!a.logs.loading() && !a.logs.error() && logs().length === 0" [emptyText]="text.empty" (retry)="a.logs.reload()" />
        @if (!a.logs.error() && logs().length > 0) {
          <bva-admin-table [paginate]="false" [head]="head" [rows]="logs()">
            <ng-template let-l>
              <td>{{ moment(l.createdAt) }}</td>
              <td>{{ l.actorLabel ?? l.actorKind }}</td>
              <td>{{ actionLabel(l.action) }}</td>
              <td>{{ l.tenantName ?? l.tenantId ?? '—' }}</td>
              <td>{{ l.ip ?? '—' }}</td>
            </ng-template>
          </bva-admin-table>
        }
        <bva-pager [page]="a.page()" [pages]="a.pages()" (changed)="a.setPage($event)" />
      </bva-admin-card>
      <bva-admin-card [title]="text.loginsTitle">
        <div class="mb-4">
          <bva-filter-chips [options]="filters" [value]="a.onlyFailed() ? 'failed' : 'all'" [label]="text.loginsTitle" (changed)="a.filterFailed($event === 'failed')" />
        </div>
        <bva-panel-state [loading]="a.logins.loading() && !a.logins.data()" [error]="a.logins.error()" [empty]="!a.logins.loading() && !a.logins.error() && logins().length === 0" [emptyText]="text.noLogins" (retry)="a.logins.reload()" />
        @if (!a.logins.error() && logins().length > 0) {
          <bva-admin-table [paginate]="false" [head]="loginsHead" [rows]="logins()">
            <ng-template let-l>
              <td>{{ moment(l.createdAt) }}</td>
              <td>{{ l.identifier }}</td>
              <td><bva-badge [label]="l.success ? text.ok : text.failed" /></td>
              <td>{{ l.ip }}</td>
            </ng-template>
          </bva-admin-table>
        }
        <bva-pager [page]="a.loginPage()" [pages]="a.loginPages()" (changed)="a.setLoginPage($event)" />
      </bva-admin-card>
    </div>
  `,
})
export class LiveAudit {
  protected readonly text = adminLive.audit
  protected readonly head = [...adminLive.audit.head]
  protected readonly loginsHead = [...adminLive.audit.loginsHead]
  protected readonly input = INPUT
  protected readonly moment = formatMoment
  protected readonly actionLabel = auditActionLabel
  protected readonly filters = [
    { id: 'all', label: adminLive.audit.allLogins },
    { id: 'failed', label: adminLive.audit.onlyFailed },
  ]
  protected readonly a = useAdminAudit()
  protected readonly logs = computed(() => this.a.logs.data()?.items ?? [])
  protected readonly logins = computed(() => this.a.logins.data()?.items ?? [])
}
