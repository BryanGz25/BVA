import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import { AdminCard, AdminTable, Badge } from './admin-card'
import { LiveCompanyDetail } from './live-company-detail'
import { LiveNewCompany } from './live-new-company'
import { PanelState } from '../panel/panel-state'
import { BTN_LINE, BTN_MAIN, INPUT, Pager } from './live-ui'
import { useAdminTenants } from '../../hooks/useAdminTenants'
import type { ApiTenant, Id } from '../../services/adminTenantService'
import { tenantBillingView } from '../../utils/tenantBilling'
import { adminLive } from '../../content/es'

const { companies: text, tenantStatus, industries } = adminLive

/** Empresas del servidor: lista con búsqueda y filtro; abre el detalle o el alta. */
@Component({
  selector: 'bva-live-companies',
  imports: [AdminCard, AdminTable, Badge, LiveCompanyDetail, LiveNewCompany, PanelState, Pager],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (selected() !== null) {
      <bva-live-company-detail [id]="selected()!" [notice]="notice()" (back)="back()" />
    } @else if (adding()) {
      <bva-live-new-company (closed)="adding.set(false)" (created)="created($event)" />
    } @else {
      <bva-admin-card [title]="text.title" [lead]="text.lead">
        <div class="mb-4 flex flex-wrap items-center gap-3">
          <input type="search" [attr.aria-label]="text.search" [placeholder]="text.search" [value]="t.q()" (input)="t.search($any($event.target).value)" [class]="input + ' w-64'" />
          <select [attr.aria-label]="text.filter" [value]="t.status()" (change)="t.filter($any($event.target).value)" [class]="input">
            <option value="">{{ text.all }}</option>
            @for (o of statuses; track o[0]) {
              <option [value]="o[0]" [selected]="t.status() === o[0]">{{ o[1] }}</option>
            }
          </select>
          <button type="button" (click)="notice.set(''); adding.set(true)" [class]="main + ' ml-auto'">+ {{ text.add }}</button>
        </div>
        <bva-panel-state [loading]="t.loading()" [error]="t.error()" [empty]="!t.loading() && !t.error() && items().length === 0" [emptyText]="text.empty" (retry)="t.reload()" />
        @if (!t.loading() && !t.error() && items().length > 0) {
          <bva-admin-table [paginate]="false" [head]="head" [rows]="items()">
            <ng-template let-c>
              @let billing = view(c);
              <td>
                <div class="flex flex-col">
                  <span class="font-semibold">{{ c.name }}</span>
                  <span class="text-xs text-dim">{{ c.slug }}</span>
                </div>
              </td>
              <td>{{ industries[c.industry] }}</td>
              <td><bva-badge [label]="statusNames[c.status]" /></td>
              <td>{{ billing.plan }}</td>
              <td>{{ billing.due }}</td>
              <td><bva-badge [label]="billing.state" /></td>
              <td>
                <button type="button" (click)="open(c.id)" [attr.aria-label]="text.view + ' ' + c.name" [class]="line">{{ text.view }}</button>
              </td>
            </ng-template>
          </bva-admin-table>
          <p class="mt-3 text-xs text-dim">{{ text.count(t.data()?.total ?? 0) }}</p>
          <bva-pager [page]="t.page()" [pages]="t.pages()" (changed)="t.setPage($event)" />
        }
      </bva-admin-card>
    }
  `,
})
export class LiveCompanies {
  protected readonly text = text
  protected readonly statusNames: Record<string, string> = tenantStatus
  protected readonly statuses = Object.entries(tenantStatus)
  protected readonly industries = industries as Record<string, string>
  protected readonly head = [...text.head]
  protected readonly input = INPUT
  protected readonly main = BTN_MAIN
  protected readonly line = BTN_LINE
  protected readonly t = useAdminTenants()
  protected readonly selected = signal<Id | null>(null)
  protected readonly adding = signal(false)
  protected readonly notice = signal('')
  protected readonly items = () => this.t.data()?.items ?? []
  protected readonly view = tenantBillingView

  protected back() {
    this.selected.set(null)
    this.t.reload()
  }
  protected open(id: Id) {
    this.notice.set('')
    this.selected.set(id)
  }
  protected created(tenant: ApiTenant) {
    this.notice.set(adminLive.form.created(tenant.name))
    this.adding.set(false)
    this.selected.set(tenant.id)
  }
}
