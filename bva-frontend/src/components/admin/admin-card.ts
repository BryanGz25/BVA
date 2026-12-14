import { ChangeDetectionStrategy, Component, TemplateRef, computed, contentChild, input } from '@angular/core'
import { NgTemplateOutlet } from '@angular/common'
import { AdminPagination } from './admin-pagination'
import { usePagination } from '../../hooks/usePagination'
import { useCellLabels } from '../../hooks/useCellLabels'

/** En pantallas angostas cada fila es una tarjeta: «columna · dato», uno debajo del otro, sin desplazarse de lado. */
const CARD_TABLE = 'max-md:block max-md:min-w-0'
const CARD_BODY = 'max-lg:[&_td]:pr-3 max-md:grid max-md:gap-3 max-md:[&_td]:py-0 max-md:[&_td]:pr-0'
const CARD_ROW = 'max-md:grid max-md:gap-2 max-md:rounded-lg max-md:border max-md:border-edge max-md:p-3 max-md:last:border'
const CARD_CELL =
  'max-md:[&>td]:grid max-md:[&>td]:grid-cols-[minmax(0,6.5rem)_minmax(0,1fr)] max-md:[&>td]:items-center max-md:[&>td]:justify-items-start max-md:[&>td]:gap-3 max-md:[&>td]:wrap-anywhere ' +
  'max-md:[&>td]:before:text-xs max-md:[&>td]:before:font-semibold max-md:[&>td]:before:tracking-wide max-md:[&>td]:before:text-dim max-md:[&>td]:before:uppercase max-md:[&>td]:before:content-[attr(data-label)]'

/** Tarjeta con título, base de todas las secciones del panel (sigue el modo claro u oscuro). */
@Component({
  selector: 'bva-admin-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-w-0 rounded-lg border border-edge bg-surface p-6 text-fg shadow-sm transition-colors duration-300' },
  template: `
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <h2 class="font-display text-xl font-semibold">{{ title() }}</h2>
        @if (lead()) {
          <p class="mt-1 text-sm text-dim">{{ lead() }}</p>
        }
      </div>
      <!-- Acciones de la sección (exportar, elegir moneda…): elementos con el atributo card-actions. -->
      <div class="flex flex-wrap items-end gap-2 empty:hidden"><ng-content select="[card-actions]" /></div>
    </div>
    <div class="mt-5 overflow-x-auto"><ng-content /></div>
  `,
})
export class AdminCard {
  readonly title = input.required<string>()
  readonly lead = input<string>()
}

const GOOD = 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
const INFO = 'bg-blue/12 text-blue-strong dark:text-blue-soft'
const WARN = 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
const BAD = 'bg-red-500/12 text-error dark:text-red-300'

const BADGE: Record<string, string> = {
  Activa: GOOD, Activo: GOOD, Vigente: GOOD, Ganada: GOOD, 'Al día': GOOD, Pagado: GOOD, Ganado: GOOD,
  Confirmada: GOOD, Completada: GOOD, Entregado: GOOD, Pagada: GOOD,
  Nueva: INFO, Nuevo: INFO, Programada: INFO, 'En prueba': INFO, Contactado: INFO, Hospedado: INFO, Enviado: INFO,
  'Por vencer': WARN, 'En gracia': WARN, 'En revisión': WARN, 'Por confirmar': WARN, Pendiente: WARN,
  Calificado: WARN, 'Por reponer': WARN, 'Pago pendiente': WARN, Pausada: WARN, Pausado: WARN, Reembolsado: WARN,
  Fallida: BAD, Suspendida: BAD, Vencida: BAD, Rechazado: BAD, Perdido: BAD, Cancelada: BAD, Cancelado: BAD,
  'No asistió': BAD,
}

/** Etiqueta de estado con color según su significado. */
@Component({
  selector: 'bva-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'hostClass()' },
  template: `{{ label() }}`,
})
export class Badge {
  readonly label = input.required<string>()
  protected readonly hostClass = computed(
    () => `inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${BADGE[this.label()] ?? 'bg-subtle text-dim'}`,
  )
}

/**
 * Tabla con encabezados; si hay muchas filas, las divide en páginas. Con `[paginate]="false"` muestra
 * todas las filas recibidas: para las secciones que ya paginan en el servidor (con su `Pager`).
 * Cada fila se escribe como un `<ng-template let-row>` con sus `<td>` dentro.
 */
@Component({
  selector: 'bva-admin-table',
  imports: [NgTemplateOutlet, AdminPagination],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="overflow-x-auto">
      <table [class]="'w-full min-w-136 text-left text-sm ' + cardTable">
        <thead class="max-md:sr-only">
          <tr class="border-b border-edge text-xs tracking-wide text-dim uppercase">
            @for (h of head(); track $index) {
              <th class="py-2 pr-4 font-semibold max-lg:pr-3">{{ h }}</th>
            }
          </tr>
        </thead>
        @for (key of [shownPage()]; track key) {
          <tbody [class]="'animate-fade-in [&_td]:py-3 [&_td]:pr-4 [&_td]:align-middle ' + cardBody">
            @for (row of shown(); track $index) {
              <tr [class]="'border-b border-edge transition-colors last:border-0 hover:bg-subtle/60 ' + cardRow">
                <ng-container *ngTemplateOutlet="rowTemplate(); context: { $implicit: row, index: $index }" />
              </tr>
            }
          </tbody>
        }
      </table>
    </div>
    @if (paginate() && paged.pages() > 1) {
      <bva-admin-pagination
        [page]="paged.page()"
        [pages]="paged.pages()"
        [from]="paged.from()"
        [to]="paged.to()"
        [total]="paged.total()"
        (changed)="paged.setPage($event)"
      />
    }
  `,
})
export class AdminTable {
  readonly head = input.required<readonly string[]>()
  readonly rows = input.required<readonly unknown[]>()
  readonly paginate = input(true)
  protected readonly rowTemplate = contentChild.required(TemplateRef)
  protected readonly paged = usePagination(() => this.rows())
  protected readonly shown = computed(() => (this.paginate() ? this.paged.visible() : this.rows()))
  protected readonly shownPage = computed(() => this.paged.page())
  protected readonly cardTable = CARD_TABLE
  protected readonly cardBody = CARD_BODY
  protected readonly cardRow = `${CARD_ROW} ${CARD_CELL}`
  constructor() {
    useCellLabels(
      () => this.head(),
      () => this.shown(),
    )
  }
}

/** Fila de cifras clave (tarjetas) para la parte superior de cada sección. */
@Component({
  selector: 'bva-stat-tiles',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <ul class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      @for (s of items(); track s.label) {
        <li class="rounded-lg border border-edge bg-surface p-5 text-fg shadow-sm transition-colors duration-300">
          <p class="text-sm text-dim">{{ s.label }}</p>
          <p class="mt-2 font-display text-2xl font-semibold tabular-nums wrap-break-word">{{ s.value }}</p>
          @if (s.hint) {
            <p class="mt-1 text-xs text-dim">{{ s.hint }}</p>
          }
        </li>
      }
    </ul>
  `,
})
export class StatTiles {
  readonly items = input.required<readonly { label: string; value: string; hint?: string }[]>()
}
