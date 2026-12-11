import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { count } from '../../utils/adminMetrics'

/** Lista ordenada (páginas, sitios, agentes) con una barra fina proporcional a la mayor. */
@Component({
  selector: 'bva-rank-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid content-start gap-3', role: 'region', '[attr.aria-label]': 'title()' },
  template: `
    <h3 class="text-sm font-semibold">{{ title() }}</h3>
    @if (items().length === 0) {
      <p class="text-sm text-dim">{{ empty() }}</p>
    } @else {
      <ol class="m-0 grid list-none gap-2.5 p-0">
        @for (item of items(); track item.label) {
          <li class="grid gap-1">
            <span class="flex items-baseline justify-between gap-3 text-sm">
              <span class="min-w-0 truncate">{{ item.label }}</span>
              <span class="font-semibold tabular-nums">{{ count(item.value) }}</span>
            </span>
            <span aria-hidden="true" class="h-1.5 overflow-hidden rounded-full bg-subtle">
              <span class="block h-full rounded-full bg-accent/80" [style.width.%]="width(item.value)"></span>
            </span>
          </li>
        }
      </ol>
    }
  `,
})
export class RankList {
  readonly title = input.required<string>()
  readonly empty = input.required<string>()
  readonly items = input.required<readonly { label: string; value: number }[]>()
  protected readonly count = count
  private readonly max = computed(() => Math.max(1, ...this.items().map((i) => i.value)))
  protected width(value: number) {
    return Math.round((value / this.max()) * 100)
  }
}
