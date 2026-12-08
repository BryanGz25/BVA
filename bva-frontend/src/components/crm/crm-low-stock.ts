import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { useCrmLoad } from '../../hooks/useCrmLoad'
import { crm } from '../../content/es'
import type { CrmRow } from '../../utils/crm'

/** Alerta de productos con poca existencia. */
@Component({
  selector: 'bva-crm-low-stock',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (items().length) {
      <div role="status" class="rounded-md bg-amber-50 p-3 text-sm text-amber-900">
        <p class="font-semibold">{{ text.lowStock.title(items().length) }}</p>
        <p class="mt-1 wrap-break-word">{{ summary() }}</p>
      </div>
    }
  `,
})
export class CrmLowStock {
  protected readonly text = crm
  private readonly load = useCrmLoad<{ items: CrmRow[] }>(() => '/commerce/low-stock')
  protected readonly items = computed(() => this.load.data()?.items ?? [])
  protected readonly summary = computed(() =>
    this.items().slice(0, 10).map((p) => crm.lowStock.item(String(p['name']), Number(p['stock']))).join(' · '),
  )
}
