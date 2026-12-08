import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { Button } from '../ui/button'
import type { AgentStoreState } from '../../hooks/useAgentStore'
import { agentStore as text } from '../../content/es'
import { money } from '../../utils/agentStore'

@Component({
  selector: 'bva-panel-agent-test-payment',
  imports: [AdminCard, Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (a().testOrder(); as order) {
      <bva-admin-card [title]="text.test">
        <p>{{ text.order }} {{ order.id }} · {{ money(order.total) }}</p>
        <div class="mt-3 flex gap-3">
          @for (outcome of outcomes; track outcome) {
            <bva-button [disabled]="a().busy()" (click)="a().simulate(outcome)">{{ outcome === 'paid' ? text.approve : text.reject }}</bva-button>
          }
        </div>
      </bva-admin-card>
    }
  `,
})
export class PanelAgentTestPayment {
  readonly a = input.required<AgentStoreState>()
  protected readonly text = text
  protected readonly money = money
  protected readonly outcomes = ['paid', 'failed'] as const
}
