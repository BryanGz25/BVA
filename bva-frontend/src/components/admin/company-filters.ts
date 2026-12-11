import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { BTN_LINE, INPUT } from './live-ui'
import type { TenantFilterKey, useAdminTenants } from '../../hooks/useAdminTenants'
import { adminLive } from '../../content/es'

const { companies: text, tenantStatus, industries, billing } = adminLive
const f = text.filters

type Option = [value: string, label: string]
const SELECTS: { key: TenantFilterKey; label: string; options: Option[] }[] = [
  { key: 'status', label: text.filter, options: [['', text.all], ...Object.entries(tenantStatus)] },
  { key: 'industry', label: f.industry, options: [['', f.any], ...Object.entries(industries)] },
  { key: 'plan', label: f.plan, options: [['', f.any], ...Object.entries(billing.plans), ['none', f.noPlan]] },
  { key: 'billing', label: f.billing, options: [['', f.any], ...Object.entries(f.billingOptions)] },
  { key: 'sort', label: f.sort, options: Object.entries(f.sorts).map(([id, label]): Option => [id === 'recent' ? '' : id, label]) },
]

/** Búsqueda, filtros y orden de la lista de empresas. */
@Component({
  selector: 'bva-company-filters',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-wrap items-end gap-3' },
  template: `
    <input type="search" [attr.aria-label]="text.search" [placeholder]="text.search" [value]="list().q()" (input)="list().search($any($event.target).value)" [class]="input + ' w-64'" />
    @for (s of selects; track s.key) {
      <label class="flex flex-col gap-1 text-xs font-semibold text-dim">
        {{ s.label }}
        <select (change)="list().setFilter(s.key, $any($event.target).value)" [class]="input">
          @for (o of s.options; track o[0]) {
            <option [value]="o[0]" [selected]="list().filters()[s.key] === o[0]">{{ o[1] }}</option>
          }
        </select>
      </label>
    }
    @if (list().active()) {
      <button type="button" (click)="list().clear()" [class]="line">{{ f.clear }}</button>
    }
  `,
})
export class CompanyFilters {
  readonly list = input.required<ReturnType<typeof useAdminTenants>>()
  protected readonly text = text
  protected readonly f = f
  protected readonly selects = SELECTS
  protected readonly input = INPUT
  protected readonly line = BTN_LINE
}
