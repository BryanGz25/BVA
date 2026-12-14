import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { AdminCard, AdminTable, Badge } from './admin-card'
import { FilterChips } from '../ui/filter-chips'
import { admin } from '../../content/es'
import { useCompanyFilter, type KindFilter } from '../../hooks/useAdminFilters'
import type { DemoTenant } from '../../config/adminDemo'
import { formatColones } from '../../utils/pricing'
import { formatDate, planLabel, subscriptionState, tenantQuote } from '../../utils/adminBilling'

/** Lista de empresas: búsqueda, filtro por tipo de página y lo clave de cada una en una fila. */
@Component({
  selector: 'bva-admin-companies',
  imports: [AdminCard, AdminTable, Badge, FilterChips],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-3">
          <label class="sr-only" for="admin-search">{{ text.search }}</label>
          <input id="admin-search" type="search" [placeholder]="text.search" [value]="f.query()" (input)="f.setQuery($any($event.target).value)" class="min-h-10 w-56 rounded-md border border-edge px-3 text-sm focus-visible:border-blue" />
          <bva-filter-chips [options]="kinds()" [value]="f.kind()" [label]="text.title" (changed)="f.setKind($any($event))" />
        </div>
        <button type="button" (click)="add.emit()" class="min-h-10 cursor-pointer rounded-md bg-blue px-4 text-sm font-semibold text-white hover:bg-blue-strong">+ {{ text.add }}</button>
      </div>
      @if (f.list().length === 0) {
        <p class="rounded-md bg-subtle p-6 text-center text-sm text-dim">{{ text.empty }}</p>
      } @else {
        <bva-admin-table [head]="head" [rows]="f.list()">
          <ng-template let-t>
            <td>
              <div class="flex flex-col">
                <span class="font-semibold">{{ t.name }}</span>
                <span class="text-xs wrap-anywhere text-dim">{{ t.email }}</span>
              </div>
            </td>
            <td>{{ plan(t) }}</td>
            <td>{{ t.billing === 'anual' ? 'Anual' : 'Mensual' }}</td>
            <td><span class="font-semibold whitespace-nowrap">{{ colones(quote(t)) }}</span></td>
            <td><span class="whitespace-nowrap">{{ date(t.nextCharge) }}</span></td>
            <td><bva-badge [label]="state(t)" /></td>
            <td>
              <button type="button" (click)="opened.emit(t.id)" [attr.aria-label]="text.view + ' ' + t.name" class="min-h-9 cursor-pointer rounded-md border border-fg px-3 text-xs font-semibold transition-colors hover:bg-fg hover:text-surface">{{ text.view }}</button>
            </td>
          </ng-template>
        </bva-admin-table>
      }
      <p class="mt-3 text-xs text-dim">{{ text.count(f.list().length) }}</p>
    </bva-admin-card>
  `,
})
export class AdminCompanies {
  readonly tenants = input.required<readonly DemoTenant[]>()
  readonly today = input.required<string>()
  readonly opened = output<number>()
  readonly add = output<void>()
  protected readonly text = admin.companies
  protected readonly head = [...admin.companies.head]
  protected readonly colones = formatColones
  protected readonly date = formatDate
  protected readonly plan = planLabel
  protected readonly f = useCompanyFilter(() => this.tenants())
  protected readonly kinds = computed(() =>
    (Object.keys(this.text.kinds) as KindFilter[]).map((id) => ({ id, label: this.text.kinds[id], count: this.f.counts()[id] })),
  )
  protected quote(t: DemoTenant) {
    return tenantQuote(t).perMonth
  }
  protected state(t: DemoTenant) {
    return subscriptionState(t, this.today())
  }
}
