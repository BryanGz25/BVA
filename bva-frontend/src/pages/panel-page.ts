import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { PanelState } from '../components/panel/panel-state'
import { AdminSidebar } from '../components/admin/admin-sidebar'
import { IdleWarning } from '../components/admin/idle-warning'
import { PanelShell } from '../components/admin/panel-shell'
import { PanelTopBar } from '../components/admin/panel-top-bar'
import { PageLoader } from '../components/ui/page-loader'
import { PanelHome } from '../components/panel/panel-home'
import { PanelRequests } from '../components/panel/panel-requests'
import { PanelModules } from '../components/panel/panel-modules'
import { PanelTeam } from '../components/panel/panel-team'
import { PanelAgents } from '../components/panel/panel-agents'
import { PanelPrivacy } from '../components/panel/panel-privacy'
import { CrmPanel } from '../components/crm/crm-panel'
import { PanelProfile } from '../components/panel/panel-profile'
import { PanelBranding } from '../components/panel/panel-branding'
import { PanelFiles } from '../components/panel/panel-files'
import { PanelWhatsapp } from '../components/panel/panel-whatsapp'
import { useAdminTheme } from '../hooks/useAdminTheme'
import { usePageMeta } from '../hooks/usePageMeta'
import { useSubscriptionNotice } from '../hooks/useSubscriptionNotice'
import { useTabParam } from '../hooks/useTabParam'
import { PanelSupport } from '../components/panel/panel-support'
import { AgentSection } from '../components/agentSection/agent-section'
import { useLicensedAgents } from '../hooks/useLicensedAgents'
import { useTenantSession } from '../hooks/useTenantSession'
import { buildAccentPalette } from '../utils/accentColor'
import { agentOfTab, groupedTabs, tabsFor, type PanelTab } from '../utils/tenantPanel'
import { isCrmTab, type CrmTab } from '../utils/crmTabs'
import { account, agentSections, crm, panel } from '../content/es'

const TAB_LABELS: Record<string, string> = { ...panel.tabs, ...crm.tabs, perfil: account.profile.tab }

/**
 * /panel: panel de una empresa cliente, con su color de marca y modo claro u oscuro. Cada rol ve
 * solo sus pestañas (el servidor aplica los mismos permisos). Sin sesión lleva a /ingresar; sin
 * actividad, avisa y cierra a los 5 minutos.
 */
@Component({
  selector: 'bva-panel-page',
  imports: [PanelState, 
    AdminSidebar, IdleWarning, PanelShell, PanelTopBar, PageLoader, PanelHome, PanelRequests, PanelModules,
    PanelTeam, PanelAgents, PanelPrivacy, CrmPanel, PanelProfile, PanelBranding, PanelFiles, PanelWhatsapp, PanelSupport, AgentSection,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (session.status() !== 'ok' || !session.user() || !session.tenant()) {
      <bva-panel-shell [theme]="theme.theme()" [busy]="session.status() === 'checking'">
        @if (session.status() === 'error') {
          <p role="alert" class="mt-8 rounded-md border border-edge bg-surface p-4 text-error">{{ text.error }}</p>
        } @else {
          <p class="pt-8 text-sm text-dim">{{ text.checking }}</p>
          <bva-page-loader [page]="true" />
        }
      </bva-panel-shell>
    } @else {
      @let user = session.user()!;
      @let tenant = session.tenant()!;
      <bva-panel-shell [theme]="theme.theme()" labelledBy="panel-title" [accent]="accent()">
        @if (session.idle.phase().phase === 'warning') {
          @defer (on immediate) {
            <bva-idle-warning [secondsLeft]="secondsLeft()" (stayConnected)="session.idle.stayConnected()" (leave)="session.logout()" />
          }
        }
        <bva-panel-top-bar
          [title]="tenant.name"
          titleId="panel-title"
          [subtitle]="text.signedIn(user.fullName, text.roles[user.role])"
          [isDark]="theme.isDark()"
          [logoutLabel]="text.logout"
          (themeToggled)="theme.toggle()"
          (logout)="session.logout()"
        >
          <span leading aria-hidden="true" class="grid size-10 shrink-0 place-items-center rounded-md bg-accent font-display text-lg font-bold text-accent-contrast sm:size-12">{{ tenant.name.charAt(0) }}</span>
        </bva-panel-top-bar>
        @if (inactiveSubscription()) {
          <div role="alert" class="mt-4 rounded-md border border-edge bg-subtle p-4 text-fg">
            <p>{{ text.subscriptionInactive }}</p>
            @if (tabs().includes('plan')) {
              <button type="button" class="mt-2 cursor-pointer font-semibold underline" (click)="setTab('plan')">{{ crmTabs.plan }}</button>
            }
          </div>
        }
        <p class="mt-3 text-xs text-dim">{{ text.sessionNote }}</p>

        <div class="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
          <bva-admin-sidebar [tabs]="sidebarTabs()" [active]="current()" [label]="text.nav" (selected)="setTab($any($event))" [logoutLabel]="text.logout" (logout)="session.logout()" />
          @for (key of [current()]; track key) {
            <div class="min-w-0 animate-panel-in">
              @switch (current()) {
                @case ('inicio') { @defer (on immediate) { <bva-panel-home [session]="session" [tabs]="tabs()" (tab)="setTab($event)" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
                @case ('solicitudes') { @defer (on immediate) { <bva-panel-requests [canConvert]="session.modules().includes('crm')" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
                @case ('whatsapp') { @defer (on immediate) { <bva-panel-whatsapp [role]="user.role" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
                @case ('archivos') { @defer (on immediate) { <bva-panel-files [role]="user.role" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
                @case ('modulos') { @defer (on immediate) { <bva-panel-modules [active]="session.modules()" [company]="tenant.name" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
                @case ('agentes') { @defer (on immediate) { <bva-panel-agents [role]="user.role" [modules]="session.modules()" [company]="tenant.name" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
                @case ('soporte') { @defer (on immediate) { <bva-panel-support /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
                @case ('equipo') { @defer (on immediate) { <bva-panel-team [role]="user.role" [selfId]="user.id" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
                @case ('marca') { @defer (on immediate) { <bva-panel-branding [tenant]="tenant" (saved)="session.updateTenant($event)" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
                @case ('perfil') { @defer (on immediate) { <bva-panel-profile [user]="user" (userChange)="session.updateUser($event)" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
                @case ('privacidad') { @defer (on immediate) { <bva-panel-privacy [session]="session" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> } }
                @default {
                  @if (agentTab(); as agent) {
                    @defer (on immediate) {
                      <bva-agent-section [agent]="agent" [role]="user.role" [modules]="session.modules()" [configured]="licensed.configured()" (goTab)="setTab($any($event))" />
                    } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> }
                  }
                  @if (crmTab(); as t) {
                    @defer (on immediate) {
                      <bva-crm-panel [tab]="t" [role]="user.role" [company]="tenant.name" [modules]="session.modules()" />
                    } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> }
                  }
                }
              }
            </div>
          }
        </div>
      </bva-panel-shell>
    }
  `,
})
export class PanelPage {
  protected readonly text = panel
  protected readonly crmTabs = crm.tabs
  protected readonly inactiveSubscription = useSubscriptionNotice()
  protected readonly session = useTenantSession()
  protected readonly theme = useAdminTheme()
  /** Agentes con licencia: cada uno tiene su sección en el grupo «Agentes de IA» del menú. */
  protected readonly licensed = useLicensedAgents(() => this.session.user() !== null && this.session.modules().includes('ai_agents'))
  // Antes de tener la sesión no se sabe el rol: sin pestañas, la URL se respeta igual.
  protected readonly tabs = computed<PanelTab[]>(() => {
    const user = this.session.user()
    return user ? tabsFor(user.role, this.session.modules(), this.licensed.codes()) : []
  })
  private readonly param = useTabParam<PanelTab>(() => this.tabs(), 'inicio')
  protected readonly current = this.param[0]
  protected readonly setTab = this.param[1]
  protected readonly accent = computed(() => {
    const color = this.session.tenant()?.primaryColor
    return color ? buildAccentPalette(color) : undefined
  })
  protected readonly sidebarTabs = computed(() =>
    groupedTabs(this.tabs()).map((t) => ({ id: t.id, label: TAB_LABELS[t.id] ?? agentSections.names[agentOfTab(t.id) ?? ''] ?? t.id, group: panel.groups[t.group] })),
  )
  protected readonly secondsLeft = computed(() => {
    const phase = this.session.idle.phase()
    return phase.phase === 'warning' ? phase.secondsLeft : 0
  })
  protected readonly agentTab = computed(() => {
    const code = agentOfTab(this.current())
    return code ? (this.licensed.agents().find((a) => a.code === code) ?? null) : null
  })
  protected readonly crmTab = computed<CrmTab | null>(() => {
    const tab: string = this.current()
    return isCrmTab(tab) ? tab : null
  })
  constructor() {
    usePageMeta({ title: panel.title, description: panel.description, noindex: true })
  }
}
