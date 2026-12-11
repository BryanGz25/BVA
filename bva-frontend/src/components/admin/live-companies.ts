import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal, untracked } from '@angular/core'
import { AdminCard, AdminTable, Badge } from './admin-card'
import { LiveCompanyDetail } from './live-company-detail'
import { LiveNewCompany } from './live-new-company'
import { PanelState } from '../panel/panel-state'
import { ExportButton } from './export-button'
import { CompanyFilters } from './company-filters'
import { CompanyBulkBar } from './company-bulk-bar'
import { OurCompanyCard } from './our-company-card'
import { BTN_LINE, BTN_MAIN, Pager, formatDay } from './live-ui'
import { useAdminTenants } from '../../hooks/useAdminTenants'
import { mailFilterFor, useCompanyBulk } from '../../hooks/useCompanyBulk'
import type { ApiTenant, Id } from '../../services/adminTenantService'
import { initials } from '../../utils/blankPreview'
import { tenantBillingView } from '../../utils/tenantBilling'
import { adminLive } from '../../content/es'

const { companies: text, tenantStatus, industries } = adminLive

/** Empresas del servidor: lista con búsqueda, filtros y acciones en lote; abre el detalle o el alta. */
@Component({
  selector: 'bva-live-companies',
  imports: [
    AdminCard, AdminTable, Badge, LiveCompanyDetail, LiveNewCompany, PanelState, Pager, ExportButton, CompanyFilters, CompanyBulkBar, OurCompanyCard,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (selected() !== null) {
      <bva-live-company-detail [id]="selected()!" [notice]="notice()" (back)="back()" />
    } @else if (adding()) {
      <bva-live-new-company (closed)="adding.set(false)" (created)="created($event)" />
    } @else {
      <bva-admin-card [title]="text.title" [lead]="text.lead">
        <bva-export-button card-actions kind="empresas" />
        <bva-export-button card-actions kind="usuarios" [label]="exportUsers" />
        <bva-our-company-card [company]="t.data()?.platform" (opened)="openPlatform()" />
        <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
          <bva-company-filters [list]="t" />
          <button type="button" (click)="notice.set(''); adding.set(true)" [class]="main">+ {{ text.add }}</button>
        </div>
        <bva-company-bulk-bar [bulk]="bulk" (mail)="mail.emit(mailFilter())" />
        <bva-panel-state [loading]="t.loading()" [error]="t.error()" [empty]="!t.loading() && !t.error() && items().length === 0" [emptyText]="text.empty" (retry)="t.reload()" />
        @if (!t.loading() && !t.error() && items().length > 0) {
          <label class="mb-2 flex w-fit cursor-pointer items-center gap-2 text-xs font-semibold">
            <input type="checkbox" [checked]="allChecked()" (change)="bulk.togglePage(pageIds())" class="size-4 accent-blue" />
            {{ text.bulk.selectAll }}
          </label>
          <bva-admin-table [paginate]="false" [head]="head" [rows]="items()">
            <ng-template let-c>
              @let billing = view(c);
              <td>
                <input type="checkbox" [checked]="bulk.isSelected(c.id)" (change)="bulk.toggle(c.id)" [attr.aria-label]="text.bulk.select(c.name)" class="size-4 cursor-pointer accent-blue" />
              </td>
              <td>
                <div class="flex min-w-44 items-center gap-3">
                  <span aria-hidden="true" class="grid size-9 shrink-0 place-items-center rounded-lg text-xs font-bold text-white" [style.background]="c.primaryColor">{{ initials(c.name) }}</span>
                  <span class="flex min-w-0 flex-col">
                    <span class="font-semibold">{{ c.name }}</span>
                    <span class="text-xs text-dim">{{ c.slug }}</span>
                  </span>
                </div>
              </td>
              <td>{{ industryNames[c.industry] }}</td>
              <td><bva-badge [label]="statusNames[c.status]" /></td>
              <td>{{ billing.plan }}</td>
              <td>{{ billing.due }}</td>
              <td><bva-badge [label]="billing.state" /></td>
              <td>
                @if (c.usage; as u) {
                  <div class="flex flex-col text-xs">
                    <span>{{ text.usage(u.users, u.visits30, u.aiRuns30) }}</span>
                    <span class="text-dim">{{ u.lastLoginAt ? text.lastLogin(day(u.lastLoginAt)) : text.neverLogged }}</span>
                  </div>
                } @else {
                  —
                }
              </td>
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
  /** Estado de la URL («activa», «suspendida»…) con que se abre la lista ya filtrada. */
  readonly initial = input<string>()
  /** Empresa con que se abre la ficha (desde Finanzas u otra sección). */
  readonly openId = input<Id>()
  /** Abre Correos con las empresas elegidas. */
  readonly mail = output<string>()
  /** Se cerró la ficha (para quitar el id de la URL). */
  readonly closed = output<void>()
  protected readonly text = text
  protected readonly exportUsers = adminLive.export.users
  protected readonly statusNames: Record<string, string> = tenantStatus
  protected readonly industryNames = industries as Record<string, string>
  protected readonly head = ['', ...text.head]
  protected readonly main = BTN_MAIN
  protected readonly line = BTN_LINE
  protected readonly initials = initials
  protected readonly day = formatDay
  protected readonly view = tenantBillingView
  protected readonly t = useAdminTenants(() => this.initial())
  protected readonly bulk = useCompanyBulk(() => this.t.reload())
  protected readonly selected = signal<Id | null>(null)
  protected readonly adding = signal(false)
  protected readonly notice = signal('')
  protected readonly items = computed(() => this.t.data()?.items ?? [])
  protected readonly pageIds = computed(() => this.items().map((c) => c.id))
  protected readonly allChecked = computed(() => this.items().length > 0 && this.pageIds().every((id) => this.bulk.isSelected(id)))
  protected readonly mailFilter = () => mailFilterFor(this.bulk.selected())

  constructor() {
    // Si llega una empresa para abrir (desde Finanzas), se abre su ficha.
    effect(() => {
      const id = this.openId()
      if (id !== undefined) untracked(() => this.selected.set(id))
    })
  }

  protected back() {
    this.selected.set(null)
    this.closed.emit()
    this.t.reload()
  }
  protected open(id: Id) {
    this.notice.set('')
    this.selected.set(id)
  }
  protected openPlatform() {
    const platform = this.t.data()?.platform
    if (platform) this.open(platform.id)
  }
  protected created(tenant: ApiTenant) {
    this.notice.set(adminLive.form.created(tenant.name))
    this.adding.set(false)
    this.selected.set(tenant.id)
  }
}
