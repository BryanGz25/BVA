import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { barHeights, count, shortDay } from '../../utils/adminMetrics'
import { adminLive } from '../../content/es'

const { visits: text } = adminLive.metrics

/**
 * Barras de una sola serie (visitas por día) en el color de acento. Cada barra muestra su cifra al
 * pasar el cursor; la tabla oculta da los mismos datos a los lectores de pantalla.
 */
@Component({
  selector: 'bva-metric-bars',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <figure class="m-0 grid gap-3">
      <figcaption class="text-sm font-semibold">{{ title() }}</figcaption>
      <div class="relative h-40 border-b border-edge">
        <ol aria-hidden="true" class="absolute inset-0 m-0 flex list-none items-end gap-0.5 p-0">
          @for (item of items(); track item.day; let i = $index) {
            <li class="group relative flex h-full min-w-0 flex-1 items-end justify-center">
              <span class="block w-full max-w-4 rounded-t-sm bg-accent/85 transition-colors duration-200 group-hover:bg-accent" [style.height.%]="heights()[i]"></span>
              <span class="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-md border border-edge bg-surface px-2 py-1 text-xs font-semibold whitespace-nowrap text-fg shadow-lg group-hover:block">
                {{ tip(item.day, item.views) }}
              </span>
            </li>
          }
        </ol>
      </div>
      @if (items().length > 0) {
        <div aria-hidden="true" class="flex justify-between text-xs text-dim">
          <span>{{ formatLabel()(items()[0]!.day) }}</span>
          <span>{{ formatLabel()(items().at(-1)!.day) }}</span>
        </div>
      }
      <table class="sr-only">
        <caption>{{ title() }}</caption>
        <thead><tr><th scope="col">{{ heads()[0] }}</th><th scope="col">{{ heads()[1] }}</th></tr></thead>
        <tbody>
          @for (item of items(); track item.day) {
            <tr><td>{{ formatLabel()(item.day) }}</td><td>{{ value(item.views) }}</td></tr>
          }
        </tbody>
      </table>
    </figure>
  `,
})
export class MetricBars {
  readonly title = input.required<string>()
  readonly items = input.required<readonly { day: string; views: number }[]>()
  /** Para otras series: etiqueta de cada barra, formato de la cifra y columnas. */
  readonly formatLabel = input<(key: string) => string>(shortDay)
  readonly formatValue = input<(value: number) => string>()
  readonly heads = input<readonly [string, string]>([text.tableDay, text.tableViews])
  protected readonly heights = computed(() => barHeights(this.items().map((i) => i.views)))
  protected value(views: number) {
    const format = this.formatValue()
    return format ? format(views) : count(views)
  }
  protected tip(key: string, views: number) {
    const format = this.formatValue()
    return format ? `${this.formatLabel()(key)}: ${format(views)}` : text.chartLabel(this.formatLabel()(key), views)
  }
}
