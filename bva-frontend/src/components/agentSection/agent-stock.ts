import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { stockLevels } from '../../utils/agentViews'
import type { CrmRow } from '../../utils/crm'
import { agentSections } from '../../content/es'

/** Inventario: lo que se acaba primero arriba, con una barra de cuánto queda. */
@Component({
  selector: 'bva-agent-stock',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (items().length === 0) {
      <p class="m-0 text-sm text-dim">{{ text.empty }}</p>
    } @else {
      <ul class="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
        @for (item of items(); track item.id) {
          <li class="grid gap-1 rounded-md border border-edge p-3 text-sm">
            <div class="flex flex-wrap items-baseline justify-between gap-x-3">
              <span class="min-w-0 font-semibold wrap-break-word">{{ item.name }}</span>
              <span [class]="'text-xs font-semibold ' + (item.out ? 'text-error dark:text-red-300' : 'text-amber-700 dark:text-amber-300')">{{ item.out ? text.out : text.units(item.stock) }}</span>
            </div>
            <span aria-hidden="true" class="h-1.5 overflow-hidden rounded-full bg-subtle">
              <span [class]="'block h-full rounded-full ' + (item.out ? 'bg-red-500' : 'bg-amber-500')" [style.width.%]="item.level * 100"></span>
            </span>
            @if (item.sku) {
              <span class="text-xs text-dim">{{ item.sku }}</span>
            }
          </li>
        }
      </ul>
    }
  `,
})
export class AgentStock {
  readonly rows = input.required<readonly CrmRow[]>()
  protected readonly text = agentSections.views.stock
  protected readonly items = computed(() => stockLevels(this.rows()))
}
