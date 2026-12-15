import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { AgentOutput } from './agent-output'
import { BTN_LINE, BTN_MAIN, formatMoment } from '../admin/live-ui'
import type { PanelAgentsState } from '../../hooks/usePanelAgents'
import type { TenantRole } from '../../services/tenantPanelService'
import { panelRights } from '../../utils/tenantPanel'
import { panel, panelExtras } from '../../content/es'

const RESULT_TONE: Record<string, string> = {
  ok: 'bg-[rgba(15,118,110,0.12)] text-success',
  revisar: 'bg-[rgba(245,158,11,0.15)] text-[#92400e]',
  error: 'bg-[rgba(196,35,31,0.1)] text-error',
}

/** Bitácora de ejecuciones: ver el resultado (no el rol de solo lectura) y aprobar lo pendiente. */
@Component({
  selector: 'bva-panel-agent-runs',
  imports: [AdminCard, AgentOutput],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-card [title]="text.runsTitle" [lead]="text.runsLead">
      @if (!agents().loading() && agents().runs().length === 0) {
        <p class="text-sm text-dim">{{ text.noRuns }}</p>
      }
      @if (rights().approve && pending() > 0) {
        <p class="mb-3 text-sm font-semibold text-[#92400e]">{{ extra.pending(pending()) }}</p>
      }
      @if (agents().approveError()) {
        <p role="alert" class="mb-3 text-sm text-error">{{ agents().approveError() }}</p>
      }
      <ul class="m-0 grid list-none gap-2 p-0">
        @for (r of agents().runs(); track r.id) {
          <li class="grid gap-1 rounded-md border border-edge p-3 text-sm sm:grid-cols-[9rem_minmax(0,1fr)_auto] sm:items-center sm:gap-3">
            <span class="text-xs text-dim">{{ moment(r.executedAt) }}</span>
            <span class="min-w-0 wrap-break-word">
              <span class="font-semibold">{{ nameOf(r.agent) }}</span> · {{ r.inputSummary }}
              <span class="ml-1 rounded-full bg-subtle px-2 py-0.5 text-xs text-dim">{{ text.triggers[r.trigger] }}</span>
              @if (r.reviewReason) {
                <span class="block text-xs text-[#92400e]">{{ r.reviewReason }}</span>
              }
            </span>
            <span class="flex flex-wrap items-center gap-2 justify-self-start sm:justify-self-end">
              <span [class]="'rounded-full px-2.5 py-0.5 text-xs font-semibold ' + tone[r.result]">{{ text.results[r.result] }}</span>
              @if (r.approvedAt) {
                <span class="text-xs font-semibold text-success">✓ {{ extra.approved }}</span>
              }
              @if (canSee(r)) {
                <button type="button" [attr.aria-expanded]="shown() === r.id" (click)="toggle(r.id)" [class]="line">{{ shown() === r.id ? extra.hideOutput : extra.showOutput }}</button>
              }
              @if (rights().approve && r.result === 'revisar' && !r.approvedAt) {
                <button type="button" [disabled]="agents().approving() !== null" (click)="agents().approve(r.id)" [class]="main">{{ agents().approving() === r.id ? extra.approving : extra.approve }}</button>
              }
            </span>
            @if (canSee(r) && shown() === r.id) {
              <bva-agent-output class="sm:col-span-3" [output]="r.output" [reviewReason]="r.reviewReason" />
            }
          </li>
        }
      </ul>
    </bva-admin-card>
  `,
})
export class PanelAgentRuns {
  readonly agents = input.required<PanelAgentsState>()
  readonly role = input.required<TenantRole>()
  protected readonly text = panel.agents
  protected readonly extra = panelExtras.agents
  protected readonly tone = RESULT_TONE
  protected readonly line = BTN_LINE
  protected readonly main = BTN_MAIN
  protected readonly moment = formatMoment
  protected readonly shown = signal<string | null>(null)
  protected readonly rights = computed(() => panelRights(this.role()))
  protected readonly pending = computed(() => this.agents().runs().filter((r) => r.result === 'revisar' && !r.approvedAt).length)
  protected readonly nameOf = (code: string | null) => this.agents().agents().find((x) => x.code === code)?.name ?? code ?? ''
  protected readonly canSee = (r: { output?: unknown }) => this.rights().seeOutput && r.output !== undefined && r.output !== null
  protected toggle(id: string) {
    this.shown.update((current) => (current === id ? null : id))
  }
}
