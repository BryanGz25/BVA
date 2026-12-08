import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminCard, StatTiles } from './admin-card'
import { PanelState } from '../panel/panel-state'
import { SelectField } from './live-ui'
import { LiveAgentSalesProducts } from './live-agent-sales-products'
import { LiveAgentSalesCourtesy } from './live-agent-sales-courtesy'
import { AgentSalesSubscriptions } from './agent-sales-subscriptions'
import { AgentSalesOrders } from './agent-sales-orders'
import { AgentSalesUsage } from './agent-sales-usage'
import { useAdminAgentSales } from '../../hooks/useAdminAgentSales'
import { useAgentSalesFilters } from '../../hooks/useAgentSalesFilters'
import { marginLabel, salesCompanies } from '../../utils/agentSales'
import { money } from '../../utils/agentStore'
import { adminAgentSales } from '../../content/es'

/** Venta de agentes: cifras y margen, precios, suscripciones, compras, consumo y cortesías. */
@Component({
  selector: 'bva-live-agent-sales',
  imports: [
    AdminCard, StatTiles, PanelState, SelectField, LiveAgentSalesProducts, LiveAgentSalesCourtesy, AgentSalesSubscriptions,
    AgentSalesOrders, AgentSalesUsage,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (a.data() && !a.error()) {
      @let d = a.data()!;
      <div class="grid gap-6">
        <h2 class="font-display text-xl font-semibold">{{ text.title }}</h2>
        <p role="status" class="empty:hidden">{{ a.message() }}</p>
        <bva-stat-tiles [items]="tiles()" />
        <p class="text-xs text-dim">{{ text.marginNote }}</p>
        <div class="max-w-xs">
          <bva-select-field [label]="text.filterCompany" [value]="f.company()" (changed)="f.setCompany($event)">
            <option value="">{{ text.allCompanies }}</option>
            @for (c of companies(); track c.id) { <option [value]="c.id">{{ c.name }}</option> }
          </bva-select-field>
        </div>
        <bva-agent-sales-subscriptions [data]="d" [a]="a" [f]="f" />
        <bva-agent-sales-orders [data]="d" [f]="f" />
        <bva-agent-sales-usage [data]="d" [company]="f.company()" />
        <bva-live-agent-sales-products [a]="a" />
        <bva-live-agent-sales-courtesy [a]="a" />
      </div>
    } @else {
      <bva-admin-card [title]="text.title">
        <bva-panel-state [loading]="a.loading()" [error]="a.error()" [empty]="false" emptyText="" (retry)="a.reload()" />
      </bva-admin-card>
    }
  `,
})
export class LiveAgentSales {
  readonly initial = input<string>()
  protected readonly text = adminAgentSales
  protected readonly a = useAdminAgentSales()
  protected readonly f = useAgentSalesFilters(() => this.initial())
  protected readonly tiles = computed(() => {
    const s = this.a.data()?.summary
    if (!s) return []
    const values = [
      String(s.activeSubscriptions), String(s.inGrace), String(s.paused), money(s.monthlyRecurring),
      money(s.revenueThisMonth), money(s.aiCostThisMonth), marginLabel(s.revenueThisMonth, s.aiCostThisMonth),
    ]
    return this.text.stats.map((label, i) => ({ label, value: values[i] }))
  })
  protected readonly companies = computed(() => {
    const d = this.a.data()
    return d ? salesCompanies([...d.subscriptions, ...d.orders, ...d.quotas]) : []
  })
}
