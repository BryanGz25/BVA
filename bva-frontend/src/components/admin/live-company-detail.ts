import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core'
import { AdminCard, Badge } from './admin-card'
import { FilterChips } from '../ui/filter-chips'
import { LiveCompanyBilling } from './live-company-billing'
import { LiveCompanyGeneral } from './live-company-general'
import { LiveCompanyUsers } from './live-company-users'
import { LiveCompanyWhatsapp } from './live-company-whatsapp'
import { LiveLicenses } from './live-licenses'
import { LivePlatformNotes } from './live-platform-notes'
import { LiveRequests } from './live-requests'
import { LiveSitePreview } from './live-site-preview'
import { PanelState } from '../panel/panel-state'
import { Feedback, INPUT, SelectField, formatDay } from './live-ui'
import { LiveCompanySummary } from './live-company-summary'
import { useAdminTenant } from '../../hooks/useAdminTenants'
import type { ApiTenantStatus, Id } from '../../services/adminTenantService'
import { tenantBillingView } from '../../utils/tenantBilling'
import { adminLive } from '../../content/es'

const { detail: text, tenantStatus } = adminLive

type Tab = keyof typeof text.tabs

/** Ficha de una empresa: estado y cobro arriba; datos, cobros, agentes, usuarios y seguimiento. */
@Component({
  selector: 'bva-live-company-detail',
  imports: [
    AdminCard, Badge, FilterChips, Feedback, SelectField, PanelState, LiveCompanyBilling, LiveCompanyGeneral, LiveCompanyUsers,
    LiveCompanyWhatsapp, LiveLicenses, LivePlatformNotes, LiveRequests, LiveSitePreview, LiveCompanySummary,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="grid gap-6">
      <button type="button" (click)="back.emit()" class="w-fit cursor-pointer text-sm font-semibold text-dim hover:text-fg">← {{ text.back }}</button>
      @if (notice()) {
        <p role="status" class="rounded-md bg-success px-4 py-2 text-sm font-semibold text-white">{{ notice() }}</p>
      }
      @if (t.detail.data(); as data) {
        @let billing = view();
        <bva-admin-card [title]="data.tenant.name" [lead]="data.tenant.slug + ' · ' + text.since(day(data.tenant.createdAt))">
          <div class="flex flex-wrap items-end gap-3">
            <bva-badge [label]="status[data.tenant.status]" />
            @if (billing) {
              <bva-badge [label]="billing.state" />
              @if (data.tenant.subscription) {
                <span class="text-sm text-dim">{{ billing.plan }} · {{ billing.due }}</span>
              }
            }
            <bva-select-field [label]="text.status" [value]="data.tenant.status" [disabled]="t.busy()" (changed)="setStatus($event)">
              @for (o of statuses; track o[0]) {
                <option [value]="o[0]">{{ o[1] }}</option>
              }
            </bva-select-field>
            <label class="flex min-w-56 flex-1 flex-col gap-1 text-xs font-semibold">
              {{ text.reason }}
              <input [value]="reason()" maxlength="300" (input)="reason.set($any($event.target).value)" [class]="input" />
            </label>
          </div>
          @if (data.tenant.statusReason) {
            <p class="mt-2 text-sm">{{ text.reasonShown(data.tenant.statusReason) }}</p>
          }
          <p class="mt-2 text-xs text-dim">{{ text.statusHelp }}</p>
          <div class="mt-3"><bva-feedback [state]="t.state()" /></div>
        </bva-admin-card>
        <bva-filter-chips [options]="tabs" [value]="tab()" [label]="text.sections" (changed)="choose($any($event))" />
        @switch (tab()) {
          @case ('summary') {
            <bva-live-company-summary [tenantId]="id()" />
          }
          @case ('general') {
            <bva-live-company-general [tenant]="data.tenant" [modules]="data.modules" [api]="t" />
          }
          @case ('site') {
            <bva-admin-card [title]="text.site.title">
              <bva-live-site-preview [tenant]="data.tenant" [modules]="data.modules" />
            </bva-admin-card>
          }
          @case ('billing') {
            <bva-live-company-billing [tenantId]="tenantId()" />
          }
          @case ('agents') {
            <bva-live-licenses [tenantId]="id()" [modules]="data.modules" />
          }
          @case ('whatsapp') {
            <bva-live-company-whatsapp [tenantId]="tenantId()" />
          }
          @case ('users') {
            <bva-live-company-users [tenantId]="id()" />
          }
          @case ('requests') {
            <bva-live-requests [tenantId]="tenantId()" />
          }
          @case ('notes') {
            <bva-live-platform-notes [tenantId]="tenantId()" />
          }
        }
      } @else {
        <bva-admin-card [title]="companiesTitle">
          <bva-panel-state [loading]="t.detail.loading()" [error]="t.detail.error()" [empty]="false" emptyText="" (retry)="t.detail.reload()" />
        </bva-admin-card>
      }
    </div>
  `,
})
export class LiveCompanyDetail {
  readonly id = input.required<Id>()
  readonly notice = input('')
  readonly back = output<void>()
  protected readonly text = text
  protected readonly status = tenantStatus
  protected readonly statuses = Object.entries(tenantStatus)
  protected readonly companiesTitle = adminLive.companies.title
  protected readonly tabs = (Object.keys(text.tabs) as Tab[]).map((id) => ({ id, label: text.tabs[id] }))
  protected readonly day = formatDay
  protected readonly t = useAdminTenant(() => this.id())
  protected readonly tab = signal<Tab>('summary')
  protected readonly reason = signal('')
  protected readonly input = INPUT
  protected readonly tenantId = computed(() => String(this.id()))
  protected readonly view = computed(() => {
    const data = this.t.detail.data()
    return data ? tenantBillingView(data.tenant) : null
  })

  // Al volver al resumen se relee la cabecera: un pago pudo cambiar el vencimiento.
  protected choose(next: Tab) {
    this.tab.set(next)
    if (next === 'summary') this.t.detail.reload()
  }
  protected setStatus(value: string) {
    void this.t.setStatus(value as ApiTenantStatus, this.reason())
  }
}
