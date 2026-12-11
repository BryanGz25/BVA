import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import { PanelState } from '../panel/panel-state'
import { AdminShell } from './admin-shell'
import { AdminDeletions } from './admin-deletions'
import { LiveAgentRuns } from './live-agent-runs'
import { LiveAgentSales } from './live-agent-sales'
import { LiveAudit } from './live-audit'
import { LiveCampaigns } from './live-campaigns'
import { LiveCompanies } from './live-companies'
import { LiveConsents } from './live-consents'
import { LiveLegal } from './live-legal'
import { LiveOverview } from './live-overview'
import { LivePayments } from './live-payments'
import { LivePlatformClients } from './live-platform-clients'
import { LivePlatformNotes } from './live-platform-notes'
import { LiveReceivedInvoices } from './live-received-invoices'
import { LiveRequests } from './live-requests'
import { LiveRevenue } from './live-revenue'
import { LiveSecurity } from './live-security'
import { LiveSubscriptions } from './live-subscriptions'
import { LiveDecor } from './live-decor'
import { adminLive } from '../../content/es'

type View = { tab: string; filter?: string }

/** Panel conectado al servidor: cada sección carga y guarda sus propios datos. */
@Component({
  selector: 'bva-live-admin',
  imports: [PanelState, 
    AdminShell, AdminDeletions, LiveAgentRuns, LiveAgentSales, LiveAudit, LiveCampaigns, LiveCompanies, LiveConsents, LiveLegal,
    LiveOverview, LivePayments, LivePlatformClients, LivePlatformNotes, LiveReceivedInvoices, LiveRequests, LiveRevenue,
    LiveSecurity, LiveSubscriptions, LiveDecor,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-shell [tabs]="tabs" [current]="view().tab" (tab)="open($event)">
      <!-- Al cambiar de sección (o de filtro) la sección se vuelve a crear, como si fuera nueva. -->
      @for (v of [view()]; track v) {
        @switch (v.tab) {
          @case ('notes') { @defer (on immediate) { <bva-live-platform-notes /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('consents') { @defer (on immediate) { <bva-live-consents /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('legal') { @defer (on immediate) { <bva-live-legal /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('clients') { @defer (on immediate) { <bva-live-platform-clients /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('agentRuns') { @defer (on immediate) { <bva-live-agent-runs /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('agentSales') { @defer (on immediate) { <bva-live-agent-sales [initial]="v.filter" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('tenants') { @defer (on immediate) { <bva-live-companies /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('subscriptions') { @defer (on immediate) { <bva-live-subscriptions [initial]="v.filter" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('payments') { @defer (on immediate) { <bva-live-payments [initial]="v.filter" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('income') { @defer (on immediate) { <bva-live-revenue /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('invoices') { @defer (on immediate) { <bva-live-received-invoices [initial]="v.filter" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('requests') { @defer (on immediate) { <bva-live-requests [initial]="v.filter" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('campaigns') { @defer (on immediate) { <bva-live-campaigns /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('audit') { @defer (on immediate) { <bva-live-audit /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('deletions') { @defer (on immediate) { <bva-admin-deletions /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('decor') { @defer (on immediate) { <bva-live-decor /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @case ('security') { @defer (on immediate) { <bva-live-security /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
          @default { @defer (on immediate) { <bva-live-overview (opened)="open($event.tab, $event.filter)" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
        }
      }
    </bva-admin-shell>
  `,
})
export class LiveAdmin {
  protected readonly tabs = adminLive.tabs
  protected readonly view = signal<View>({ tab: 'overview' })
  protected open(tab: string, filter?: string) {
    this.view.set({ tab, filter })
  }
}
