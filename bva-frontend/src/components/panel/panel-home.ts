import { AgentActivityCard } from '../agentSection/agent-activity-card'
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { Button } from '../ui/button'
import { AdminCard } from '../admin/admin-card'
import { CrmHomeStats } from '../crm/crm-home-stats'
import { PanelAccountSummary } from './panel-account-summary'
import { PanelIndicators } from './panel-indicators'
import { PanelOnboarding } from './panel-onboarding'
import { MODULE_LABELS, type ModuleKey } from '../../config/adminDemo'
import { hasWhatsapp, whatsappUrl } from '../../config/site'
import { panel } from '../../content/es'
import { initials } from '../../utils/blankPreview'
import { tenantSiteUrl } from '../../routing/paths'
import type { PanelTab } from '../../utils/tenantPanel'
import type { TenantSession } from '../../hooks/useTenantSession'

const DATE = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'long', year: 'numeric' })

/** Inicio del panel: la empresa, sus módulos activos y accesos rápidos según el rol. */
@Component({
  selector: 'bva-panel-home',
  imports: [Button, AdminCard, CrmHomeStats, PanelAccountSummary, PanelIndicators, PanelOnboarding, AgentActivityCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (session().user(); as user) {
      @if (session().tenant(); as tenant) {
        <div class="grid gap-6">
          <bva-admin-card [title]="text.greeting(user.fullName)" [lead]="text.lead">
            <div class="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-md bg-subtle p-4">
              <span aria-hidden="true" class="grid size-14 place-items-center rounded-md font-display text-xl font-bold text-white" [style.background]="tenant.primaryColor">{{ initial(tenant.name) }}</span>
              <div class="flex min-w-0 flex-col gap-1">
                <span class="text-xs font-semibold tracking-wide text-dim uppercase">{{ text.company }}</span>
                <p class="font-display text-xl font-bold wrap-break-word">{{ tenant.name }}</p>
                <p class="flex flex-wrap items-center gap-2 text-sm text-dim">
                  <span class="rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-fg">{{ statusLabel(tenant.status) }}</span>
                  {{ text.since(date(tenant.createdAt)) }}
                </p>
              </div>
            </div>
          </bva-admin-card>

          <bva-panel-onboarding [slug]="tenant.slug" [logoUrl]="tenant.logoUrl" [modules]="session().modules()" [tabs]="tabs()" (tab)="tab.emit($event)" />

          <bva-agent-activity-card [tabs]="tabs()" (tab)="tab.emit($event)" />

          @if (tabs().includes('plan')) {
            <bva-panel-account-summary (tab)="tab.emit($event)" />
          }

          <bva-crm-home-stats />

          <bva-panel-indicators [tourism]="tenant.industry === 'tourism' || session().modules().includes('tourism')" />

          <bva-admin-card [title]="text.modules">
            @if (session().modules().length) {
              <ul class="m-0 flex list-none flex-wrap gap-2 p-0">
                @for (m of session().modules(); track m) {
                  <li class="rounded-full bg-[rgba(47,91,255,0.1)] px-3 py-1.5 text-sm font-semibold text-blue-strong dark:text-blue-soft">✓ {{ moduleLabel(m) }}</li>
                }
              </ul>
            } @else {
              <p class="text-sm text-dim">{{ text.noModules }}</p>
            }
          </bva-admin-card>

          <bva-admin-card [title]="text.shortcuts" [lead]="text.help">
            <div class="flex flex-wrap gap-3">
              @if (tabs().includes('solicitudes')) {
                <bva-button (click)="tab.emit('solicitudes')">{{ text.seeRequests }}</bva-button>
              }
              <bva-button variant="secondary" [href]="siteUrl(tenant.slug)">{{ text.seeSite }} ↗</bva-button>
              @if (tabs().includes('modulos')) {
                <bva-button variant="secondary" (click)="tab.emit('modulos')">{{ text.addModules }}</bva-button>
              }
              <bva-button variant="secondary" (click)="tab.emit('privacidad')">{{ text.myData }}</bva-button>
              @if (tabs().includes('soporte')) {
                <bva-button variant="secondary" (click)="tab.emit('soporte')">{{ text.ticket }}</bva-button>
              }
              @if (whatsapp) {
                <bva-button variant="ghost" [href]="support(tenant.name)">{{ text.support }} ↗</bva-button>
              }
            </div>
          </bva-admin-card>
        </div>
      }
    }
  `,
})
export class PanelHome {
  readonly session = input.required<TenantSession>()
  readonly tabs = input.required<PanelTab[]>()
  readonly tab = output<PanelTab>()
  protected readonly text = panel.home
  protected readonly whatsapp = hasWhatsapp
  protected readonly initial = initials
  protected readonly date = (v: string) => DATE.format(new Date(v))
  protected readonly statusLabel = (s: string) => (panel.status as Record<string, string>)[s] ?? s
  protected readonly moduleLabel = (m: string) => MODULE_LABELS[m as ModuleKey] ?? m
  protected readonly siteUrl = tenantSiteUrl
  protected readonly support = (name: string) => whatsappUrl(`Hola BVA, soy de ${name} y necesito ayuda con mi panel.`)
}
