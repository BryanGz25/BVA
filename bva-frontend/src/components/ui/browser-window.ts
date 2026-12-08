import { ChangeDetectionStrategy, Component, ElementRef, computed, input, viewChild } from '@angular/core'

/**
 * Marco de navegador para vistas previas: barra con los tres puntos y la dirección, y un área
 * con desplazamiento propio. El contenido se desplaza sin mover la página completa.
 * Contenido extra: `<div actions>` junto a la dirección y `<div overlay>` encima del contenido.
 */
@Component({
  selector: 'bva-browser-window',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'hostClass()' },
  template: `
    <div class="flex items-center gap-3 border-b border-line bg-mist px-4 py-2.5">
      <span aria-hidden="true" class="flex gap-1.5">
        <span class="size-2.5 rounded-full bg-[#ff5f57]"></span>
        <span class="size-2.5 rounded-full bg-[#febc2e]"></span>
        <span class="size-2.5 rounded-full bg-[#28c840]"></span>
      </span>
      <span class="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-white px-3 py-1 text-[0.75rem] text-muted">
        <span aria-hidden="true" [class]="live() ? 'text-success' : ''">●</span>
        <span class="truncate">{{ url() }}</span>
      </span>
      <ng-content select="[actions]" />
    </div>
    <div
      #scroller
      role="region"
      [attr.aria-label]="label()"
      tabindex="0"
      class="relative min-h-0 flex-1 overflow-y-auto overscroll-contain"
    >
      <ng-content />
    </div>
    <ng-content select="[overlay]" />
  `,
})
export class BrowserWindow {
  /** Dirección que se muestra en la barra (sin https://). */
  readonly url = input.required<string>()
  /** Punto verde en la barra: la página está "en línea". */
  readonly live = input(false)
  /** Nombre de la región desplazable, para lectores de pantalla. */
  readonly label = input.required<string>()
  readonly className = input('')
  private readonly scroller = viewChild.required<ElementRef<HTMLDivElement>>('scroller')
  /** Área desplazable (para llevar la vista a una sección). */
  readonly scrollElement = computed(() => this.scroller().nativeElement)
  protected readonly hostClass = computed(
    () =>
      `relative mx-auto flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-line bg-white shadow-[0_30px_80px_-40px_rgba(10,10,11,0.45)] ${this.className()}`,
  )
}
