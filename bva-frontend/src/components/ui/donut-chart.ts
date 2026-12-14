import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { useChartHover } from '../../hooks/useChartHover'
import { donutArcs, shares } from '../../utils/charts'
import { plainNumber, shareColor, type ShareItem } from './share-bar'

/** Colores por orden fijo; los estados (bien, aviso, mal) usan los suyos, nunca uno de serie. */
const STROKE = ['stroke-series-1', 'stroke-series-2', 'stroke-series-3', 'stroke-series-4', 'stroke-series-5'] as const
const STROKE_TONE = { good: 'stroke-chart-good', warn: 'stroke-chart-warn', bad: 'stroke-chart-bad', none: 'stroke-dim/40' } as const

/**
 * Dona: de qué se compone un total, con el total en el centro. Al pasar el cursor (o con las
 * flechas) por una parte, el centro dice su cifra y su porcentaje. La leyenda siempre muestra cifra
 * y porcentaje de cada parte, así el color nunca es la única pista. Máximo 6 partes.
 */
@Component({
  selector: 'bva-donut-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: '@container grid content-start gap-4', role: 'region', '[attr.aria-label]': 'title()' },
  template: `
    <h3 class="m-0 text-sm font-semibold">{{ title() }}</h3>
    <div class="grid items-center gap-5 @md:grid-cols-[auto_minmax(0,1fr)]">
      @if (total() === 0) {
        <div aria-hidden="true" class="relative mx-auto size-32">
          <svg viewBox="0 0 100 100" class="size-full">
            <circle cx="50" cy="50" r="40" class="fill-none stroke-subtle" stroke-width="14" stroke-dasharray="4 3" />
          </svg>
          <div class="absolute inset-0 grid place-content-center text-center">
            <span class="font-display text-xl font-semibold text-dim tabular-nums">0</span>
            <span class="text-xs leading-tight text-dim">{{ unit() }}</span>
          </div>
        </div>
        <p class="m-0 text-sm text-dim">{{ empty() }}</p>
      } @else {
        <div
          role="img"
          tabindex="0"
          [attr.aria-label]="summary()"
          (keydown)="hover.onKeyDown($event)"
          (blur)="hover.clear()"
          (mouseleave)="hover.clear()"
          class="relative mx-auto size-40 rounded-full outline-offset-4 focus-visible:outline-2 focus-visible:outline-blue"
        >
          <svg aria-hidden="true" viewBox="0 0 100 100" class="size-full -rotate-90">
            <circle cx="50" cy="50" r="40" class="fill-none stroke-subtle" stroke-width="14" />
            @for (arc of arcs(); track $index; let i = $index) {
              @if (arc) {
                <circle
                  cx="50" cy="50" r="40"
                  [attr.stroke-width]="hover.active() === i ? 17 : 14"
                  [attr.stroke-dasharray]="arc.dash"
                  [attr.stroke-dashoffset]="arc.offset"
                  (mouseenter)="hover.active.set(i)"
                  [class]="'fill-none transition-[stroke-width,opacity] duration-200 ' + stroke(i) + (hover.active() !== null && hover.active() !== i ? ' opacity-40' : '')"
                />
              }
            }
          </svg>
          <div aria-hidden="true" class="pointer-events-none absolute inset-0 grid place-content-center px-6 text-center">
            @let a = hover.active();
            <span class="font-display text-2xl font-semibold tabular-nums">{{ formatValue()(a === null ? total() : parts()[a]!.value) }}</span>
            <span class="text-xs leading-tight text-dim">{{ a === null ? unit() : parts()[a]!.label + ' · ' + percents()[a] + ' %' }}</span>
          </div>
        </div>
        <ul class="m-0 grid list-none gap-1.5 p-0 text-sm">
          @for (item of parts(); track item.id; let i = $index) {
            <li
              (mouseenter)="hover.active.set(i)"
              (mouseleave)="hover.clear()"
              [class]="'flex items-center justify-between gap-3 rounded-md px-2 py-1 transition-colors ' + (hover.active() === i ? 'bg-subtle' : '')"
            >
              <span class="flex min-w-0 items-center gap-2">
                <span aria-hidden="true" [class]="'size-2.5 shrink-0 rounded-full ' + dot(item, i)"></span>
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
    </div>
  `,
})
export class DonutChart {
  readonly title = input.required<string>()
  readonly items = input.required<readonly ShareItem[]>()
  /** Qué se cuenta, bajo el total del centro («empresas», «tickets»…). */
  readonly unit = input.required<string>()
  readonly formatValue = input<(value: number) => string>(plainNumber)
  /** Texto si el total es 0. */
  readonly empty = input.required<string>()
  protected readonly parts = computed(() => this.items().slice(0, 6))
  protected readonly hover = useChartHover(() => this.parts().length)
  protected readonly percents = computed(() => shares(this.parts().map((p) => p.value)))
  protected readonly total = computed(() => this.parts().reduce((sum, p) => sum + Math.max(0, p.value), 0))
  protected readonly arcs = computed(() => donutArcs(this.parts().map((p) => p.value)))
  protected readonly summary = computed(
    () => `${this.title()}: ${this.parts().map((p, i) => `${p.label} ${this.formatValue()(p.value)} (${this.percents()[i]} %)`).join(', ')}`,
  )
  protected readonly dot = shareColor
  protected stroke(i: number) {
    const item = this.parts()[i]!
    return item.tone ? STROKE_TONE[item.tone] : (STROKE[i] ?? STROKE_TONE.none)
  }
}
