import { ChangeDetectionStrategy, Component, ElementRef, computed, input, output, viewChild } from '@angular/core'
import { useCenterActive } from '../../hooks/useCenterActive'

/**
 * Barra de progreso y lista de pasos de un asistente. Se puede volver a cualquier paso ya
 * visitado; los que faltan aparecen punteados y deshabilitados. El contenido proyectado va junto
 * al progreso (p. ej. el botón «¿Cómo funciona?»).
 */
@Component({
  selector: 'bva-step-track',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-3' },
  template: `
    <div class="flex items-center justify-between gap-3 text-[0.8rem] font-semibold text-muted">
      <span>{{ progressLabel() }}</span>
      <span class="flex items-center gap-3">
        <ng-content />
        <span aria-hidden="true">{{ percentRounded() }}%</span>
      </span>
    </div>
    <div class="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
      <div class="h-full rounded-full bg-blue transition-[width] duration-520 ease-brand" [style.width.%]="percent()"></div>
    </div>
    <!-- Una sola fila que se desliza: así las opciones del paso quedan a la vista sin bajar. -->
    <ol
      #row
      [attr.aria-label]="navLabel()"
      class="-mx-1 m-0 flex list-none gap-1.5 overflow-x-auto px-1 pb-1 scrollbar-thin mask-[linear-gradient(90deg,#000_calc(100%-28px),transparent)]"
    >
      @for (item of steps(); track item.id; let index = $index) {
        @let current = index === step();
        @let open = isOpen(index);
        @let done = index < reached() && !current;
        <li class="shrink-0">
          <button
            type="button"
            (click)="goTo.emit(index)"
            [disabled]="!open"
            [attr.aria-current]="current ? 'step' : null"
            [class]="
              'flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-[0.8rem] font-semibold transition-colors duration-160 ease-brand disabled:cursor-not-allowed ' +
              (current
                ? 'bg-ink text-white'
                : open
                  ? 'bg-white text-ink hover:bg-mist border-line'
                  : 'bg-transparent text-muted border-dashed border-line')
            "
          >
            <span aria-hidden="true" [class]="done ? 'text-blue' : ''">{{ done ? '✓' : index + 1 }}</span>
            {{ item.short }}
          </button>
        </li>
      }
    </ol>
  `,
})
export class StepTrack {
  readonly steps = input.required<readonly { id: string; short: string }[]>()
  readonly step = input.required<number>()
  readonly reached = input.required<number>()
  /** "Paso 2 de 7". */
  readonly progressLabel = input.required<string>()
  /** Nombre accesible de la lista de pasos. */
  readonly navLabel = input<string>()
  /** Si se puede abrir un paso (por defecto, solo los ya visitados). */
  readonly canOpen = input<(step: number) => boolean>()
  readonly goTo = output<number>()
  private readonly row = viewChild.required<ElementRef<HTMLOListElement>>('row')
  protected readonly percent = computed(() => ((this.step() + 1) / this.steps().length) * 100)
  protected readonly percentRounded = computed(() => Math.round(this.percent()))

  constructor() {
    useCenterActive(() => this.row().nativeElement, () => this.step())
  }

  protected isOpen(index: number) {
    const check = this.canOpen()
    return check ? check(index) : index <= this.reached()
  }
}
