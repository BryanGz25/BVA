import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core'
import { AdminCard, StatTiles } from './admin-card'
import { PanelState } from '../panel/panel-state'
import { SelectField } from './live-ui'
import { AgentAssignment } from './agent-assignment'
import { LiveAgentSalesProducts } from './live-agent-sales-products'
import { LiveAgentSalesCourtesy } from './live-agent-sales-courtesy'
import { AgentSalesSubscriptions } from './agent-sales-subscriptions'
import { AgentSalesOrders } from './agent-sales-orders'
import { AgentSalesUsage } from './agent-sales-usage'
import { AgentValueAdmin } from './agent-value-admin'
import { useAdminAgentSales } from '../../hooks/useAdminAgentSales'
import { useAgentSalesFilters } from '../../hooks/useAgentSalesFilters'
import { marginLabel, salesCompanies } from '../../utils/agentSales'
import { money } from '../../utils/agentStore'
import { adminAgentSales, adminAgentValue } from '../../content/es'

/** Venta de agentes en tres pestañas: asignación (con cortesías), analítica y precios. */
@Component({
  selector: 'bva-live-agent-sales',
  imports: [
    AdminCard, StatTiles, PanelState, SelectField, AgentAssignment, LiveAgentSalesProducts, LiveAgentSalesCourtesy, AgentSalesSubscriptions,
    AgentSalesOrders, AgentSalesUsage, AgentValueAdmin,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (a.data() && !a.error()) {
      @let d = a.data()!;
      <div class="grid gap-6">
        <h2 class="font-display text-xl font-semibold">{{ text.title }}</h2>
        <p role="status" class="empty:hidden">{{ a.message() }}</p>
        <div role="tablist" [attr.aria-label]="text.tabsLabel" class="flex gap-1 border-b border-edge">
          @for (t of tabs; track t.id) {
            <button type="button" role="tab" [id]="'agent-sales-tab-' + t.id" [attr.aria-selected]="view() === t.id" [attr.aria-controls]="'agent-sales-panel'" (click)="view.set(t.id)"
              [class]="'-mb-px cursor-pointer border-b-2 px-4 py-2 text-sm font-semibold transition-colors ' + (view() === t.id ? 'border-blue text-fg' : 'border-transparent text-dim hover:text-fg')">
              {{ t.label }}
            </button>
          }
        </div>
        <div role="tabpanel" id="agent-sales-panel" [attr.aria-labelledby]="'agent-sales-tab-' + view()" class="grid gap-6">
          @switch (view()) {
            @case ('assign') {
              <bva-agent-assignment [a]="a" />
              <bva-live-agent-sales-courtesy [a]="a" />
            }
            @case ('analytics') {
              <section class="grid gap-3">
                <h3 class="m-0 text-sm font-semibold tracking-wide text-dim uppercase">{{ text.groups.subscriptions }}</h3>
                <bva-stat-tiles [items]="subscriptionTiles()" />
              </section>
              <section class="grid gap-3">
                <h3 class="m-0 text-sm font-semibold tracking-wide text-dim uppercase">{{ text.groups.finance }}</h3>
                <bva-stat-tiles [items]="financeTiles()" />
                <p class="m-0 text-xs text-dim">{{ text.marginNote }}</p>
              </section>
              <div class="max-w-xs">
                <bva-select-field [label]="text.filterCompany" [value]="f.company()" (changed)="f.setCompany($event)">
                  <option value="">{{ text.allCompanies }}</option>
                  @for (c of companies(); track c.id) { <option [value]="c.id">{{ c.name }}</option> }
                </bva-select-field>
              </div>
              <bva-agent-sales-usage [data]="d" [company]="f.company()" />
              <bva-agent-sales-subscriptions [data]="d" [a]="a" [f]="f" />
              <bva-agent-sales-orders [data]="d" [f]="f" />
            }
            @case ('prices') {
              <bva-live-agent-sales-products [a]="a" />
            }
            @case ('value') {
              <bva-agent-value-admin />
            }
          }
        </div>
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
  // Quien llega con un filtro de empresa (desde otra pantalla) viene a mirar cifras.
  protected readonly view = linkedSignal<'assign' | 'analytics' | 'prices' | 'value'>(() => (this.initial() ? 'analytics' : 'assign'))
  protected readonly tabs = [
    { id: 'assign' as const, label: adminAgentSales.tabs.assign },
    { id: 'analytics' as const, label: adminAgentSales.tabs.analytics },
    { id: 'prices' as const, label: adminAgentSales.tabs.prices },
    { id: 'value' as const, label: adminAgentValue.tab },
  ]
  private readonly tiles = computed(() => {
    const s = this.a.data()?.summary
    if (!s) return []
    const values = [
      String(s.activeSubscriptions), String(s.inGrace), String(s.paused), money(s.monthlyRecurring),
      money(s.revenueThisMonth), money(s.aiCostThisMonth), marginLabel(s.revenueThisMonth, s.aiCostThisMonth),
    ]
    return this.text.stats.map((label, i) => ({ label, value: values[i] }))
  })
  protected readonly subscriptionTiles = computed(() => this.tiles().slice(0, 3))
  protected readonly financeTiles = computed(() => this.tiles().slice(3))
  protected readonly companies = computed(() => {
    const d = this.a.data()
    return d ? salesCompanies([...d.subscriptions, ...d.orders, ...d.quotas]) : []
  })
}
