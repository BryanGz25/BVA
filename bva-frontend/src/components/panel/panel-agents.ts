import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { Button } from '../ui/button'
import { PanelState } from './panel-state'
import { PanelAgentForm } from './panel-agent-form'
import { PanelAgentNotice } from './panel-agent-notice'
import { PanelAgentRuns } from './panel-agent-runs'
import { PanelAgentStore } from './panel-agent-store'
import { PanelAgentTokens } from './panel-agent-tokens'
import { PanelAgentValue } from './panel-agent-value'
import { usePanelAgents } from '../../hooks/usePanelAgents'
import { PATHS } from '../../routing/paths'
import type { TenantRole } from '../../services/tenantPanelService'
import { panelRights } from '../../utils/tenantPanel'
import { agentStore, panel } from '../../content/es'

/**
 * Agentes de IA de la empresa con datos reales: cuáles tiene con licencia, la bitácora (con la
 * aprobación de lo que quedó en revisión), los tokens para automatizaciones (owner o admin) y,
 * si BVA configuró la IA, ejecutar un agente con su formulario.
 */
@Component({
  selector: 'bva-panel-agents',
  imports: [AdminCard, Button, PanelState, PanelAgentForm, PanelAgentNotice, PanelAgentRuns, PanelAgentStore, PanelAgentTokens, PanelAgentValue],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-6' },
  template: `
    @if (value()) {
      <bva-panel-agent-value />
    }
    @if (role() !== 'agent') {
      <bva-panel-agent-store [role]="role()" [company]="company()" (changed)="a.reload()" />
    }
    <bva-admin-card [title]="text.title" [lead]="a.configured() ? text.lead : text.notConfigured">
      <bva-panel-state [loading]="a.loading()" [error]="a.error()" [empty]="!a.loading() && !a.error() && a.agents().length === 0" [emptyText]="text.empty" (retry)="a.reload()" />
      @if (!a.loading() && !a.error()) {
        @if (a.licensed().length === 0 && a.agents().length > 0) {
          <bva-panel-agent-notice [moduleOn]="modules().includes('ai_agents')" [company]="company()" />
        }
        @if (a.catalogWarning()) {
          <p role="status" class="mb-4 rounded-md border border-warning/40 bg-warning/10 p-4 text-sm">{{ text.catalogEmpty }}</p>
        }
        <p class="mb-3 text-sm text-dim">{{ text.count(a.licensed().length, a.agents().length) }}</p>
        <ul class="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
          @for (agent of a.agents(); track agent.code) {
            <li [id]="'agente-' + agent.code" [class]="'flex scroll-mt-32 flex-col gap-2 rounded-md border p-4 ' + (agent.licensed ? 'border-blue bg-[rgba(47,91,255,0.04)]' : 'border-edge')">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <span class="min-w-0 font-semibold wrap-break-word">{{ agent.name }}</span>
                <span [class]="'shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ' + (agent.licensed ? 'bg-blue text-white' : 'bg-subtle text-dim')">{{ agent.licensed ? text.licensed : text.notLicensed }}</span>
              </div>
              <p class="text-sm leading-snug text-dim">{{ agent.description }}</p>
              @if (agent.canRun && a.configured()) {
                <button type="button" (click)="a.openTry(agent)" [attr.aria-expanded]="a.open() === agent.slug" class="cursor-pointer self-start text-sm font-semibold text-blue-strong hover:underline dark:text-blue-soft">{{ a.open() === agent.slug ? text.close : text.try }}</button>
              }
              @if (a.open() === agent.slug) {
                <bva-panel-agent-form [a]="a" [slug]="agent.slug" />
              }
            </li>
          }
        </ul>
        <div class="mt-4"><bva-button [to]="agentsPath" variant="secondary">{{ text.more }}</bva-button></div>
      }
    </bva-admin-card>

    @if (a.quotaExhausted()) {
      <bva-button to="#agent-store">{{ extra }}</bva-button>
    }
    <bva-panel-agent-runs [agents]="a" [role]="role()" />
    @if (tokens() && a.agents().length > 0) {
      <bva-panel-agent-tokens [agents]="a.agents()" />
    }
  `,
})
export class PanelAgents {
  readonly role = input.required<TenantRole>()
  readonly modules = input.required<readonly string[]>()
  readonly company = input.required<string>()
  protected readonly text = panel.agents
  protected readonly extra = agentStore.extra
  protected readonly agentsPath = PATHS.agents
  protected readonly a = usePanelAgents()
  protected readonly tokens = computed(() => panelRights(this.role()).tokens)
  protected readonly value = computed(() => panelRights(this.role()).value)
}
