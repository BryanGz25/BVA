import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core'
import { AdminIncome, AdminOverview } from './admin-overview'
import { AdminAudit, AdminCampaigns, AdminRequests } from './admin-lists'
import { AdminAgents } from './admin-agents'
import { AdminDeletions } from './admin-deletions'
import { AdminSecurity } from './admin-security'
import { AdminCompanies } from './admin-companies'
import { AdminCompanyDetail } from './admin-company-detail'
import { AdminNewCompany } from './admin-new-company'
import { AdminSubscriptions } from './admin-subscriptions'
import { AdminPayments } from './admin-payments'
import type { AdminPanelApi } from '../../hooks/useAdminPanel'

/** Contenido de la pestaña activa del panel. Empresas, suscripciones y pagos abren el detalle. */
@Component({
  selector: 'bva-admin-sections',
  imports: [
    AdminOverview, AdminIncome, AdminAudit, AdminCampaigns, AdminRequests, AdminAgents, AdminDeletions, AdminSecurity,
    AdminCompanies, AdminCompanyDetail, AdminNewCompany, AdminSubscriptions, AdminPayments,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (api().selected(); as selected) {
      <bva-admin-company-detail [tenant]="selected" [api]="api()" />
    } @else {
      @switch (api().tab()) {
        @case ('tenants') {
          @if (adding()) {
            <bva-admin-new-company [api]="api()" (closed)="adding.set(false)" />
          } @else {
            <bva-admin-companies [tenants]="api().tenants()" [today]="api().today" (opened)="api().select($event)" (add)="adding.set(true)" />
          }
        }
        @case ('subscriptions') {
          <bva-admin-subscriptions [tenants]="api().tenants()" [today]="api().today" (opened)="open($event)" />
        }
        @case ('payments') {
          <bva-admin-payments [payments]="api().payments()" [tenants]="api().tenants()" [today]="api().today" (markPaid)="api().markPaid($event)" />
        }
        @case ('income') { <bva-admin-income /> }
        @case ('audit') { <bva-admin-audit /> }
        @case ('campaigns') { <bva-admin-campaigns /> }
        @case ('requests') { <bva-admin-requests /> }
        @case ('agents') { <bva-admin-agents /> }
        @case ('deletions') { <bva-admin-deletions /> }
        @case ('security') { <bva-admin-security [blocks]="api().blocks()" (released)="api().release($event)" /> }
        @default { <bva-admin-overview [stats]="api().stats()" /> }
      }
    }
  `,
})
export class AdminSections {
  readonly api = input.required<AdminPanelApi>()
  protected readonly adding = signal(false)
  protected open(id: number) {
    this.api().setTab('tenants')
    this.api().select(id)
  }
}
