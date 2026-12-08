import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { AdminCard } from './admin-card'
import type { AdminDashboard } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'
import { attentionItems } from '../../utils/adminAttention'

/** Lo que espera una acción; cada fila abre la sección que lo resuelve, ya filtrada. */
@Component({
  selector: 'bva-overview-attention',
  imports: [AdminCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.attentionTitle" [lead]="text.attentionLead">
      @if (items().length === 0) {
        <p class="text-sm text-dim">{{ text.attentionNone }}</p>
      } @else {
        <ul class="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
          @for (item of items(); track item.key) {
            <li>
              <button
                type="button"
                (click)="opened.emit({ tab: item.tab, filter: item.filter })"
                class="flex w-full cursor-pointer items-center gap-3 rounded-md border border-edge p-3 text-left text-sm transition-colors hover:border-blue hover:bg-subtle"
              >
                <span class="min-w-8 font-display text-2xl font-semibold">{{ item.count }}</span>
                <span class="flex-1">{{ text.attention[item.key] }}</span>
                <span aria-hidden="true">→</span>
              </button>
            </li>
          }
        </ul>
      }
    </bva-admin-card>
  `,
})
export class OverviewAttention {
  readonly data = input.required<AdminDashboard>()
  readonly opened = output<{ tab: string; filter?: string }>()
  protected readonly text = adminLive.overview
  protected readonly items = computed(() => attentionItems(this.data()))
}
