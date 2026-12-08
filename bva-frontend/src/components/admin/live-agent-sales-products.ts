import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { AdminCard } from './admin-card'
import { Button } from '../ui/button'
import type { AgentSalesState } from '../../hooks/useAdminAgentSales'
import { adminAgentSales } from '../../content/es'

@Component({
  selector: 'bva-live-agent-sales-products',
  imports: [AdminCard, Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.prices">
      <div class="overflow-x-auto">
        <table class="w-full min-w-180 text-left text-fg">
          <thead class="bg-subtle text-dim">
            <tr>
              @for (label of heads; track label) {
                <th scope="col" class="p-3">{{ label }}</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (p of a().data()!.products; track p.id + '-' + p.price + '-' + p.includedRuns + '-' + p.isActive) {
              <tr class="border-b border-edge">
                <th scope="row" class="p-3">{{ p.name }}</th>
                <td class="p-3">
                  <input [attr.form]="'agent-product-' + p.id" [attr.aria-label]="text.price" name="price" type="number" min="0" max="10000000" step="0.01" required [value]="p.price" class="w-36 rounded border border-edge bg-surface p-2 text-fg" />
                </td>
                <td class="p-3">
                  <input [attr.form]="'agent-product-' + p.id" [attr.aria-label]="text.runs" name="runs" type="number" min="0" max="1000000" step="1" required [value]="p.includedRuns" class="w-32 rounded border border-edge bg-surface p-2 text-fg" />
                </td>
                <td class="p-3">
                  <input [attr.form]="'agent-product-' + p.id" [attr.aria-label]="text.active" name="active" type="checkbox" [checked]="p.isActive" />
                </td>
                <td class="p-3">
                  <form [id]="'agent-product-' + p.id" (submit)="save($event, p.id)">
                    <bva-button type="submit" [disabled]="a().busy()">{{ text.save }}</bva-button>
                  </form>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </bva-admin-card>
  `,
})
export class LiveAgentSalesProducts {
  readonly a = input.required<AgentSalesState>()
  protected readonly text = adminAgentSales
  protected readonly heads = [adminAgentSales.product, adminAgentSales.price, adminAgentSales.runs, adminAgentSales.active, adminAgentSales.save]

  protected save(event: Event, id: string | number) {
    event.preventDefault()
    void this.a().product(id, event.target as HTMLFormElement)
  }
}
