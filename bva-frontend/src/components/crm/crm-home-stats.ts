import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { PanelState } from '../panel/panel-state'
import { TenantCharts } from './tenant-charts'
import { statTiles, useTenantStats, weekBars } from '../../hooks/useTenantStats'
import { crm } from '../../content/es'

/** Indicadores del inicio: una tarjeta por cifra y las solicitudes de las últimas semanas. */
@Component({
  selector: 'bva-crm-home-stats',
  imports: [AdminCard, PanelState, TenantCharts],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-card [title]="text.title">
      <bva-panel-state [loading]="s.loading()" [error]="s.error()" (retry)="s.reload()" />
      @if (s.data() && !s.error()) {
        <div class="grid gap-5">
          <ul class="m-0 grid list-none grid-cols-2 gap-3 p-0 xl:grid-cols-4">
            @for (tile of tiles(); track tile.label) {
              <li class="rounded-md bg-subtle p-3">
                <p class="text-xs text-dim">{{ tile.label }}</p>
                <p class="mt-1 font-display text-xl font-semibold wrap-break-word">{{ tile.value }}</p>
              </li>
            }
          </ul>
          <figure class="m-0">
            <figcaption class="text-sm font-semibold">{{ text.weeks }}</figcaption>
            <ul class="m-0 mt-2 flex h-24 list-none items-end gap-1.5 p-0">
              @for (week of bars(); track week.from) {
                <li [attr.title]="week.label" class="flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <span aria-hidden="true" class="text-xs text-dim">{{ week.count }}</span>
                  <span aria-hidden="true" class="min-h-0.5 w-full rounded-t-sm bg-blue" [style.height.%]="week.height * 0.7"></span>
                  <span class="sr-only">{{ week.label }}</span>
                </li>
              }
            </ul>
          </figure>
        </div>
      }
    </bva-admin-card>
    @if (s.data(); as data) {
      @if (!s.error()) {
        <bva-tenant-charts [stats]="data" />
      }
    }
  `,
})
export class CrmHomeStats {
  protected readonly text = crm.stats
  protected readonly s = useTenantStats()
  protected readonly tiles = computed(() => (this.s.data() ? statTiles(this.s.data()!) : []))
  protected readonly bars = computed(() => (this.s.data() ? weekBars(this.s.data()!.requests.weeks) : []))
}
