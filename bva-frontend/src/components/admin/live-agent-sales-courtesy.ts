import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminCard } from './admin-card'
import { Button } from '../ui/button'
import type { AgentSalesState } from '../../hooks/useAdminAgentSales'
import { adminAgentSales } from '../../content/es'

@Component({
  selector: 'bva-live-agent-sales-courtesy',
  imports: [AdminCard, Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.courtesy">
      <form (submit)="submit($event)" class="flex flex-wrap items-end gap-3">
        <label>
          {{ text.tenant }}
          <select name="tenant" required class="block rounded border border-edge bg-surface p-2">
            <option value="" disabled selected>{{ text.choose }}</option>
            @for (t of a().data()!.tenants; track t.id) {
              <option [value]="t.id">{{ t.name }}</option>
            }
          </select>
        </label>
        <label>
          {{ text.agent }}
          <select name="agent" required class="block rounded border border-edge bg-surface p-2">
            <option value="" disabled selected>{{ text.choose }}</option>
            @for (p of agents(); track p.code) {
              <option [value]="p.code">{{ p.name }}</option>
            }
          </select>
        </label>
        <label>
          {{ text.months }}
          <input name="months" type="number" min="1" max="12" step="1" required value="1" class="block w-24 rounded border border-edge bg-surface p-2" />
        </label>
        <label>
          {{ text.optionalRuns }}
          <input name="runs" type="number" min="1" max="100000" step="1" class="block w-32 rounded border border-edge bg-surface p-2" />
        </label>
        <bva-button type="submit" [disabled]="a().busy()">{{ text.grant }}</bva-button>
      </form>
    </bva-admin-card>
  `,
})
export class LiveAgentSalesCourtesy {
  readonly a = input.required<AgentSalesState>()
  protected readonly text = adminAgentSales
  protected readonly agents = computed(() => this.a().data()!.products.filter((p) => p.kind === 'agent'))

  protected submit(event: Event) {
    event.preventDefault()
    void this.a().courtesy(event.target as HTMLFormElement)
  }
}
