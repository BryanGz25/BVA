import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { useChartHover } from '../../hooks/useChartHover'
import { areaPath, linePath, niceMax, ticks, xPercent, yPercent } from '../../utils/charts'
import { plainNumber } from './share-bar'

/** Colores de las series en su orden fijo (la serie 1 siempre es azul, la 2 naranja, la 3 verde agua). */
const STROKE = ['stroke-series-1', 'stroke-series-2', 'stroke-series-3'] as const
const DOT = ['bg-series-1', 'bg-series-2', 'bg-series-3'] as const
/** Las marcas del eje van cortas («1,5 mil») para que quepan; la cifra exacta está en la tarjeta. */
const TICK = new Intl.NumberFormat('es-CR', { notation: 'compact', maximumFractionDigits: 1 })

export type LineSeries = { id: string; name: string; values: readonly number[] }

/**
 * Línea en el tiempo con detalle al pasar el cursor (o con las flechas del teclado): una línea
 * vertical marca el punto y una tarjeta muestra la cifra de cada serie. Con una serie se rellena el
 * área; con dos o tres hay leyenda. La tabla oculta da los mismos datos a los lectores de pantalla.
 */
@Component({
  selector: 'bva-line-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <figure class="m-0 grid gap-3">
      <figcaption class="flex flex-wrap items-baseline justify-between gap-2">
        <span class="text-sm font-semibold">{{ title() }}</span>
        @if (lines().length > 1) {
          <span aria-hidden="true" class="flex flex-wrap gap-3 text-xs text-dim">
            @for (s of lines(); track s.id; let i = $index) {
              <span class="flex items-center gap-1.5"><span [class]="'h-0.5 w-4 rounded-full ' + dots[i]"></span>{{ s.name }}</span>
            }
          </span>
        }
      </figcaption>
      @if (!hasData() && empty()) {
        <p class="m-0 rounded-md border border-dashed border-edge p-6 text-center text-sm text-dim">{{ empty() }}</p>
      } @else {
        <div class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2">
          <div aria-hidden="true" class="relative h-44 w-10 text-right text-[0.7rem] text-dim tabular-nums">
            @for (t of marks(); track t) {
              <span class="absolute right-0 -translate-y-1/2" [style.top.%]="y(t)">{{ tick.format(t) }}</span>
            }
          </div>
          <div role="img" tabindex="0" [attr.aria-label]="title()" (keydown)="hover.onKeyDown($event)" (blur)="hover.clear()" (mouseleave)="hover.clear()"
            class="relative h-44 rounded-sm outline-offset-4 focus-visible:outline-2 focus-visible:outline-blue">
            @for (t of marks(); track t) {
              <span aria-hidden="true" class="absolute inset-x-0 border-t border-chart-grid" [style.top.%]="y(t)"></span>
            }
            <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" class="absolute inset-0 size-full overflow-visible">
              @if (lines().length === 1) {
                <path [attr.d]="area()" class="fill-series-1/12 stroke-none" />
              }
              @for (s of lines(); track s.id; let i = $index) {
                <path [attr.d]="path(s.values)" vector-effect="non-scaling-stroke" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" [class]="'fill-none ' + strokes[i]" />
              }
            </svg>
            <!-- Zonas para el cursor: más anchas que la línea, una por punto. -->
            <ol aria-hidden="true" class="absolute inset-0 m-0 flex list-none p-0">
              @for (label of labels(); track $index; let i = $index) {
                <li class="h-full flex-1" (mouseenter)="hover.active.set(i)" (touchstart)="hover.active.set(i)"></li>
              }
            </ol>
            @if (hover.active() !== null) {
              @let a = hover.active()!;
              @let left = x(a);
              <span aria-hidden="true" class="pointer-events-none absolute inset-y-0 border-l border-dim/60" [style.left.%]="left"></span>
              @for (s of lines(); track s.id; let i = $index) {
                <span aria-hidden="true" [class]="'pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface ' + dots[i]"
                  [style.left.%]="left" [style.top.%]="y(s.values[a] ?? 0)"></span>
              }
              <div aria-hidden="true" [style.left.%]="left"
                [class]="'pointer-events-none absolute top-0 z-10 grid min-w-32 gap-1 rounded-md border border-edge bg-surface px-3 py-2 text-xs shadow-lg ' + (left > 60 ? '-translate-x-[calc(100%+0.75rem)]' : 'translate-x-3')">
                <span class="font-semibold">{{ formatLabel()(labels()[a]!) }}</span>
                @for (s of lines(); track s.id; let i = $index) {
                  <span class="flex items-center justify-between gap-3">
                    <span class="flex items-center gap-1.5 text-dim"><span [class]="'size-2 rounded-full ' + dots[i]"></span>{{ s.name }}</span>
                    <span class="font-semibold tabular-nums">{{ formatValue()(s.values[a] ?? 0) }}</span>
                  </span>
                }
              </div>
            }
          </div>
          <span></span>
          @if (labels().length > 0) {
            <div aria-hidden="true" class="mt-1 flex justify-between text-xs text-dim">
              <span>{{ formatLabel()(labels()[0]!) }}</span>
              @if (labels().length > 2) {
                <span>{{ formatLabel()(labels()[middle()]!) }}</span>
              }
              <span>{{ formatLabel()(labels().at(-1)!) }}</span>
            </div>
          }
        </div>
      }
      <table class="sr-only">
        <caption>{{ title() }}</caption>
        <thead><tr><th scope="col">{{ xLabel() }}</th>@for (s of lines(); track s.id) {<th scope="col">{{ s.name }}</th>}</tr></thead>
        <tbody>
          @for (label of labels(); track $index; let i = $index) {
            <tr><td>{{ formatLabel()(label) }}</td>@for (s of lines(); track s.id) {<td>{{ formatValue()(s.values[i] ?? 0) }}</td>}</tr>
          }
        </tbody>
      </table>
    </figure>
  `,
})
export class LineChart {
  readonly title = input.required<string>()
  /** Clave de cada punto del eje horizontal (día o mes). */
  readonly labels = input.required<readonly string[]>()
  /** Hasta 3 series; más se vuelven ilegibles (mejor otro gráfico). */
  readonly series = input.required<readonly LineSeries[]>()
  /** Encabezado de la primera columna de la tabla para lectores de pantalla («Día», «Mes»). */
  readonly xLabel = input.required<string>()
  readonly formatLabel = input<(key: string) => string>((k) => k)
  readonly formatValue = input<(value: number) => string>(plainNumber)
  /** Texto si no hay datos. */
  readonly empty = input<string>()
  protected readonly tick = TICK
  protected readonly strokes = STROKE
  protected readonly dots = DOT
  protected readonly hover = useChartHover(() => this.labels().length)
  protected readonly lines = computed(() => this.series().slice(0, 3))
  protected readonly max = computed(() => niceMax(Math.max(0, ...this.lines().flatMap((s) => s.values))))
  protected readonly marks = computed(() => ticks(this.max()))
  protected readonly hasData = computed(() => this.labels().length > 0 && this.lines().some((s) => s.values.some((v) => v > 0)))
  protected readonly area = computed(() => areaPath(this.lines()[0]?.values ?? [], this.max()))
  protected readonly middle = computed(() => Math.floor((this.labels().length - 1) / 2))
  protected y(value: number) {
    return yPercent(value, this.max())
  }
  protected x(index: number) {
    return xPercent(index, this.labels().length)
  }
  protected path(values: readonly number[]) {
    return linePath(values, this.max())
  }
}
