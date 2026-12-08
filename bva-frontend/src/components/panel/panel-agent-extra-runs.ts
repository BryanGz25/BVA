import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { Button } from '../ui/button'
import { useExtraRuns } from '../../hooks/useExtraRuns'
import type { AgentStoreState } from '../../hooks/useAgentStore'
import { agentStore as text } from '../../content/es'
import { money } from '../../utils/agentStore'

@Component({
  selector: 'bva-panel-agent-extra-runs',
  imports: [Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (product(); as p) {
      <div class="flex flex-wrap items-center gap-3">
        <label>
          {{ text.blocks }}
          <input class="ml-2 w-20 rounded border border-edge bg-surface p-2" type="number" min="1" max="10" [value]="q.quantity()" (input)="q.change($any($event.target).value)" />
        </label>
        <span>{{ money(+p.total * q.quantity()) }}</span>
        <bva-button [disabled]="a().busy()" (click)="a().choose(p, code(), q.quantity())">{{ text.extra }}</bva-button>
      </div>
    }
  `,
})
export class PanelAgentExtraRuns {
  readonly a = input.required<AgentStoreState>()
  readonly code = input.required<string>()
  protected readonly text = text
  protected readonly money = money
  protected readonly q = useExtraRuns()
  protected readonly product = computed(() => {
    const data = this.a().data()
    const p = data?.products.find((x) => x.kind === 'extra_runs' && x.code === 'extra100' && x.isActive)
    return p && data?.purchase.enabled && !this.a().gatewayOff() ? p : null
  })
}
