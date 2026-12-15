import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { BTN_LINE, formatMoment } from '../admin/live-ui'
import type { AgentSectionState } from '../../hooks/useAgentSection'
import { agentSections, panel, panelExtras } from '../../content/es'

const RESULT_TONE: Record<string, string> = {
  ok: 'bg-[rgba(15,118,110,0.12)] text-success',
  revisar: 'bg-[rgba(245,158,11,0.15)] text-[#92400e]',
  error: 'bg-[rgba(196,35,31,0.1)] text-error',
}

/** Ejecuciones anteriores de este agente: elegir una muestra su resultado y sus acciones arriba. */
@Component({
  selector: 'bva-agent-run-history',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-2' },
  template: `
    @if (!s().loading() && s().runs().length === 0) {
      <p class="m-0 text-sm text-dim">{{ text.historyEmpty }}</p>
    }
    @if (s().error()) {
      <p class="m-0 text-sm text-error">{{ text.dataError }}</p>
    }
    <ul class="m-0 grid list-none gap-2 p-0">
      @for (r of s().runs(); track r.id) {
        <li class="grid gap-1 rounded-md border p-3 text-sm sm:grid-cols-[9rem_minmax(0,1fr)_auto] sm:items-center sm:gap-3" [class]="s().selected()?.id === r.id ? 'border-blue' : 'border-edge'">
          <span class="text-xs text-dim">{{ moment(r.executedAt) }}</span>
          <span class="min-w-0 wrap-break-word">
            {{ r.inputSummary }}
            <span class="ml-1 rounded-full bg-subtle px-2 py-0.5 text-xs text-dim">{{ agentsText.triggers[r.trigger] }}</span>
            @if (r.reviewReason && !r.approvedAt) {
              <span class="block text-xs text-[#92400e]">{{ r.reviewReason }}</span>
            }
          </span>
          <span class="flex flex-wrap items-center gap-2 justify-self-start sm:justify-self-end">
            <span [class]="'rounded-full px-2.5 py-0.5 text-xs font-semibold ' + tone[r.result]">{{ agentsText.results[r.result] }}</span>
            @if (r.approvedAt) {
              <span class="text-xs font-semibold text-success">✓ {{ extra.approved }}</span>
            }
            @if (r.output !== undefined && r.output !== null) {
              <button type="button" [class]="line" [attr.aria-pressed]="s().selected()?.id === r.id" (click)="s().select(r.id)">
                {{ s().selected()?.id === r.id ? text.viewing : text.view }}
              </button>
            }
          </span>
        </li>
      }
    </ul>
  `,
})
export class AgentRunHistory {
  readonly s = input.required<AgentSectionState>()
  protected readonly text = agentSections
  protected readonly agentsText = panel.agents
  protected readonly extra = panelExtras.agents
  protected readonly tone = RESULT_TONE
  protected readonly line = BTN_LINE
  protected readonly moment = formatMoment
}
