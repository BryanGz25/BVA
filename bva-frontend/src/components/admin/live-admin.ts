import { ChangeDetectionStrategy, Component, computed, output } from '@angular/core'
import { PanelState } from '../panel/panel-state'
import { AdminShell } from './admin-shell'
import { AdminDeletions } from './admin-deletions'
import { LiveAgentRuns } from './live-agent-runs'
import { LiveAgentSales } from './live-agent-sales'
import { LiveAudit } from './live-audit'
import { LiveCampaigns } from './live-campaigns'
import { LiveCompanies } from './live-companies'
import { LiveConsents } from './live-consents'
import { LiveDecor } from './live-decor'
import { LiveFinance } from './live-finance'
import { LiveLegal } from './live-legal'
import { LiveMail } from './live-mail'
import { LiveOverview } from './live-overview'
import { LivePayments } from './live-payments'
import { LivePlatformClients } from './live-platform-clients'
import { LivePlatformNotes } from './live-platform-notes'
import { LiveReceivedInvoices } from './live-received-invoices'
import { LiveRequests } from './live-requests'
import { LiveRevenue } from './live-revenue'
import { LiveSecurity } from './live-security'
import { LiveSettings } from './live-settings'
import { LiveSubscriptions } from './live-subscriptions'
import { LiveSystem } from './live-system'
import { LiveTeam } from './live-team'
import { LiveTickets } from './live-tickets'
import { useAdminRoute } from '../../hooks/useAdminRoute'
import type { Id } from '../../services/adminTenantService'
import { admin, adminLive } from '../../content/es'

/**
 * Panel conectado al servidor: la sección sale de la URL (/admin/pagos?filtro=pending), así recargar,
 * «atrás» y los enlaces compartidos llevan al mismo lugar. Cada sección carga y guarda sus datos.
 */
@Component({
  selector: 'bva-live-admin',
  imports: [
    PanelState, AdminShell, AdminDeletions, LiveAgentRuns, LiveAgentSales, LiveAudit, LiveCampaigns, LiveCompanies, LiveConsents, LiveDecor,
    LiveFinance, LiveLegal, LiveMail, LiveOverview, LivePayments, LivePlatformClients, LivePlatformNotes, LiveReceivedInvoices, LiveRequests,
    LiveRevenue, LiveSecurity, LiveSettings, LiveSubscriptions, LiveSystem, LiveTeam, LiveTickets,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-shell [tabs]="tabs" [current]="tab()" (tab)="route.open($event)" [logoutLabel]="logoutLabel" (logout)="logout.emit()">
      <!-- Al cambiar de sección (o de filtro) la sección se vuelve a crear, como si fuera nueva. -->
      @for (v of [view()]; track v) {
        @switch (v.tab) {
          @case ('notes') { @defer (on immediate) { <bva-live-platform-notes /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('consents') { @defer (on immediate) { <bva-live-consents /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('legal') { @defer (on immediate) { <bva-live-legal /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('clients') { @defer (on immediate) { <bva-live-platform-clients /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('agentRuns') { @defer (on immediate) { <bva-live-agent-runs /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('agentSales') { @defer (on immediate) { <bva-live-agent-sales [initial]="v.filter" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('tenants') {
            @defer (on immediate) {
              <bva-live-companies [initial]="v.filter" [openId]="route.id()" (mail)="route.open('mail', $event)" (closed)="route.open('tenants')" />
            } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> }
          }
          @case ('subscriptions') { @defer (on immediate) { <bva-live-subscriptions [initial]="v.filter" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('payments') { @defer (on immediate) { <bva-live-payments [initial]="v.filter" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('income') { @defer (on immediate) { <bva-live-revenue /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('finance') { @defer (on immediate) { <bva-live-finance (company)="openCompany($event)" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('invoices') { @defer (on immediate) { <bva-live-received-invoices [initial]="v.filter" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('requests') { @defer (on immediate) { <bva-live-requests [initial]="v.filter" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('support') { @defer (on immediate) { <bva-live-tickets [initial]="v.filter" (company)="openCompany($event)" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('mail') { @defer (on immediate) { <bva-live-mail [initial]="v.filter" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('campaigns') { @defer (on immediate) { <bva-live-campaigns /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('audit') { @defer (on immediate) { <bva-live-audit /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('deletions') { @defer (on immediate) { <bva-admin-deletions /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('decor') { @defer (on immediate) { <bva-live-decor /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('security') { @defer (on immediate) { <bva-live-security /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('team') { @defer (on immediate) { <bva-live-team /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('system') { @defer (on immediate) { <bva-live-system /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('settings') { @defer (on immediate) { <bva-live-settings /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @default { @defer (on immediate) { <bva-live-overview (opened)="route.open($event.tab, $event.filter)" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
        }
      }
    </bva-admin-shell>
  `,
})
export class LiveAdmin {
  /** «Cerrar sesión» del menú lateral: la sesión la maneja la página. */
  readonly logout = output<void>()
  protected readonly logoutLabel = admin.logout
  protected readonly tabs = adminLive.tabs
  protected readonly route = useAdminRoute()
  protected readonly tab = computed(() => {
    const section = this.route.section()
    return this.tabs.some((t) => t.id === section) ? section : 'overview'
  })
  /** Sección y filtro: un objeto nuevo solo cuando cambia alguno (el id abierto no recrea la sección). */
  protected readonly view = computed(() => ({ tab: this.tab(), filter: this.route.filter() }), {
    equal: (a, b) => a.tab === b.tab && a.filter === b.filter,
  })
  protected openCompany(id: Id) {
    void this.route.openItem('tenants', id)
  }
}
