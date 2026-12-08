import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { Button } from '../ui/button'
import { StatusMessage } from '../ui/status-message'
import { PanelState } from './panel-state'
import { PanelAgentNotice } from './panel-agent-notice'
import { PanelAgentRuns } from './panel-agent-runs'
import { PanelAgentStore } from './panel-agent-store'
import { PanelAgentTokens } from './panel-agent-tokens'
import { usePanelAgents } from '../../hooks/usePanelAgents'
import { PATHS } from '../../routing/paths'
import type { TenantRole } from '../../services/tenantPanelService'
import { panelRights } from '../../utils/tenantPanel'
import { agentStore, panel } from '../../content/es'

/**
 * Agentes de IA de la empresa con datos reales: cuáles tiene con licencia, la bitácora (con la
 * aprobación de lo que quedó en revisión), los tokens para automatizaciones (owner o admin) y,
 * si BVA configuró la IA, probar un agente.
 */
@Component({
  selector: 'bva-panel-agents',
  imports: [AdminCard, Button, StatusMessage, PanelState, PanelAgentNotice, PanelAgentRuns, PanelAgentStore, PanelAgentTokens],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-6' },
  template: `
    @if (role() !== 'agent') {
      <bva-panel-agent-store [role]="role()" [company]="company()" (changed)="a.reload()" />
    }
    <bva-admin-card [title]="text.title" [lead]="a.configured() ? text.lead : text.notConfigured">
      <bva-panel-state [loading]="a.loading()" [error]="a.error()" [empty]="!a.loading() && !a.error() && a.agents().length === 0" [emptyText]="text.empty" (retry)="a.reload()" />
      @if (!a.loading() && !a.error()) {
        @if (a.licensed().length === 0 && a.agents().length > 0) {
          <bva-panel-agent-notice [moduleOn]="modules().includes('ai_agents')" [company]="company()" />
        }
        <p class="mb-3 text-sm text-dim">{{ text.count(a.licensed().length, a.agents().length) }}</p>
        <ul class="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
          @for (agent of a.agents(); track agent.code) {
            <li [class]="'flex flex-col gap-2 rounded-md border p-4 ' + (agent.licensed ? 'border-blue bg-[rgba(47,91,255,0.04)]' : 'border-edge')">
              <div class="flex items-start justify-between gap-2">
                <span class="font-semibold">{{ agent.name }}</span>
                <span [class]="'shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ' + (agent.licensed ? 'bg-blue text-white' : 'bg-subtle text-dim')">{{ agent.licensed ? text.licensed : text.notLicensed }}</span>
              </div>
              <p class="text-sm leading-snug text-dim">{{ agent.description }}</p>
              @if (agent.canRun && a.configured()) {
                <button type="button" (click)="a.openTry(agent)" [attr.aria-expanded]="a.open() === agent.slug" class="cursor-pointer self-start text-sm font-semibold text-blue-strong hover:underline dark:text-blue-soft">{{ a.open() === agent.slug ? text.close : text.try }}</button>
              }
              @if (a.open() === agent.slug) {
                <form novalidate (submit)="$event.preventDefault(); a.run()" class="flex flex-col gap-2 border-t border-edge pt-3">
                  <label [attr.for]="'run-' + agent.slug" class="text-xs font-semibold">{{ text.input }}</label>
                  <textarea [id]="'run-' + agent.slug" [value]="a.input()" (input)="a.input.set($any($event.target).value)" rows="6" spellcheck="false" class="rounded-sm border border-muted-on-dark bg-surface p-2 font-mono text-xs"></textarea>
                  <div class="flex flex-wrap items-center gap-2">
                    <bva-button type="submit" [disabled]="a.state().status === 'sending'">{{ a.state().status === 'sending' ? text.running : text.run }}</bva-button>
                    <bva-status-message [tone]="a.state().status === 'error' ? 'error' : a.state().status === 'ok' ? 'ok' : 'neutral'">{{ a.state().message }}</bva-status-message>
                  </div>
                </form>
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
}
