import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { Button } from '../ui/button'
import type { AgentStoreState } from '../../hooks/useAgentStore'
import { agentStore as text } from '../../content/es'
import { alreadyOwned, money, packSavings } from '../../utils/agentStore'

@Component({
  selector: 'bva-panel-agent-store-catalog',
  imports: [AdminCard, Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-5' },
  template: `
    @if (a().data(); as data) {
      @if (data.trial.available && a().trialProducts().length > 0) {
        <bva-admin-card [title]="text.trial" [lead]="text.trialLead(data.trial.days, data.trial.runs)">
          <div class="flex flex-wrap items-end gap-3">
            <label class="grid min-w-0 flex-1 gap-1">
              {{ text.agent }}
              <select (change)="a().setTrialCode($any($event.target).value)" [disabled]="!manage() || a().busy()" class="min-h-12 w-full rounded border border-edge bg-surface p-2 text-fg">
                @for (p of a().trialProducts(); track p.code) {
                  <option [value]="p.code" [selected]="p.code === a().trialAgent()">{{ p.name }}</option>
                }
              </select>
            </label>
            @if (manage()) {
              <bva-button [disabled]="a().busy()" (click)="a().action('trial', { agentCode: a().trialAgent() })">{{ text.try }}</bva-button>
            }
          </div>
        </bva-admin-card>
      }
      <h3 class="font-semibold">{{ text.catalog }}</h3>
      <div class="grid gap-4 md:grid-cols-2">
        @for (p of products(); track p.code) {
          <article class="grid gap-2 rounded-md border border-edge p-4">
            <h4 class="font-semibold">{{ p.name }}</h4>
            <p class="text-2xl font-semibold">{{ money(p.total) }}{{ text.monthly }}</p>
            <small class="text-dim">{{ money(p.price) }}{{ text.base }}</small>
            @if (p.kind === 'agent') {
              <p>{{ text.runs(p.includedRuns) }}{{ text.monthly }}</p>
            } @else {
              <ul class="grid list-disc gap-1 pl-5">
                @for (agent of p.agents; track agent.code) {
                  <li>{{ agent.name }}: {{ text.runs(agent.runs) }}{{ text.monthly }}</li>
                }
              </ul>
            }
            @if (p.kind === 'pack' && savings(p) > 0) {
              <p>{{ text.savings(money(savings(p))) }}</p>
            }
            @if (owned(p)) {
              <p class="font-semibold text-dim">{{ text.owned }}</p>
            } @else if (manage() && data.purchase.enabled && !a().gatewayOff()) {
              <bva-button [disabled]="a().busy()" (click)="a().choose(p)">{{ text.buy }}</bva-button>
            }
          </article>
        }
      </div>
    }
  `,
})
export class PanelAgentStoreCatalog {
  readonly a = input.required<AgentStoreState>()
  readonly manage = input.required<boolean>()
  protected readonly text = text
  protected readonly money = money
  protected readonly products = computed(() => this.a().data()?.products.filter((p) => p.isActive && p.kind !== 'extra_runs') ?? [])
  protected readonly savings = (p: Parameters<typeof packSavings>[0]) => packSavings(p, this.a().data()!.products)
  protected readonly owned = (p: Parameters<typeof alreadyOwned>[0]) => alreadyOwned(p, this.a().data()!.subscriptions)
}
