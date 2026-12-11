import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { shares } from '../../utils/charts'

/** Colores por orden fijo; los estados (bien, aviso, mal) tienen los suyos y nunca son una serie. */
const SERIES = ['bg-series-1', 'bg-series-2', 'bg-series-3', 'bg-series-4', 'bg-series-5'] as const
const TONES = { good: 'bg-chart-good', warn: 'bg-chart-warn', bad: 'bg-chart-bad', none: 'bg-dim/40' } as const

export type ShareItem = { id: string; label: string; value: number; tone?: keyof typeof TONES }

export const plainNumber = (value: number) => Math.round(value).toLocaleString('es-CR')
export const shareColor = (item: ShareItem, i: number) => (item.tone ? TONES[item.tone] : (SERIES[i] ?? TONES.none))

/**
 * De qué se compone un total (estados, planes, rubros): una barra dividida en partes con una
 * leyenda que dice la cifra y el porcentaje de cada una (el color nunca va solo). Máximo 6 partes.
 */
@Component({
  selector: 'bva-share-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid content-start gap-3', role: 'region', '[attr.aria-label]': 'title()' },
  template: `
    <h3 class="m-0 text-sm font-semibold">{{ title() }}</h3>
    @if (total() === 0) {
      <p class="m-0 text-sm text-dim">{{ empty() }}</p>
    } @else {
      <div aria-hidden="true" class="flex h-3 gap-0.5 overflow-hidden rounded-full">
        @for (item of parts(); track item.id; let i = $index) {
          @if (percents()[i]! > 0) {
            <span
              [title]="item.label + ': ' + formatValue()(item.value) + ' (' + percents()[i] + ' %)'"
              [class]="'h-full first:rounded-l-full last:rounded-r-full ' + color(item, i)"
              [style.flex-grow]="item.value"
              style="flex-basis: 0"
            ></span>
          }
        }
      </div>
      <ul class="m-0 grid list-none gap-1.5 p-0 text-sm">
        @for (item of parts(); track item.id; let i = $index) {
          <li class="flex items-center justify-between gap-3">
            <span class="flex min-w-0 items-center gap-2">
              <span aria-hidden="true" [class]="'size-2.5 shrink-0 rounded-sm ' + color(item, i)"></span>
              <span class="truncate">{{ item.label }}</span>
            </span>
            <span class="shrink-0 tabular-nums">
              <span class="font-semibold">{{ formatValue()(item.value) }}</span>
              <span class="text-dim"> · {{ percents()[i] }} %</span>
            </span>
          </li>
        }
      </ul>
    }
  `,
})
export class ShareBar {
  readonly title = input.required<string>()
  readonly items = input.required<readonly ShareItem[]>()
  readonly formatValue = input<(value: number) => string>(plainNumber)
  /** Texto si el total es 0. */
  readonly empty = input.required<string>()
  protected readonly parts = computed(() => this.items().slice(0, 6))
  protected readonly percents = computed(() => shares(this.parts().map((p) => p.value)))
  protected readonly total = computed(() => this.parts().reduce((sum, p) => sum + Math.max(0, p.value), 0))
  protected readonly color = shareColor
}
