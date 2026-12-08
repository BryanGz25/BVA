import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, computed, inject, input, viewChild } from '@angular/core'
import { DOCUMENT } from '@angular/common'
import { useTargetBox, useTourCard, type GuidedTourApi } from '../../hooks/useGuidedTour'
import { placeTourCard } from '../../utils/tourPosition'
import { tour } from '../../content/es'
import { IS_BROWSER } from '../../utils/browser'

const PAD = 8

/**
 * Recorrido guiado: oscurece la pantalla, resalta el elemento del paso y muestra una tarjeta
 * con la explicación junto a él (en celular, abajo). Esc cierra; las flechas avanzan y retroceden.
 * Se mueve al <body> para que ningún contenedor lo deje debajo de otros elementos fijos.
 */
@Component({
  selector: 'bva-guided-tour',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (api().step(); as step) {
      @let index = api().index()!;
      <div class="fixed inset-0 z-90">
        <!-- Clic fuera de la tarjeta: cierra el recorrido. -->
        <div class="absolute inset-0" (click)="api().close()" aria-hidden="true"></div>
        <!-- Hueco iluminado: la sombra enorme oscurece todo lo demás. -->
        <div
          aria-hidden="true"
          [class]="'pointer-events-none fixed rounded-lg outline-2 outline-offset-0 outline-blue transition-[top,left,width,height] duration-320 ease-brand ' + (box() ? '' : 'inset-0 bg-[rgba(10,10,11,0.62)] outline-0')"
          [style.top.px]="box() ? box()!.top - pad : null"
          [style.left.px]="box() ? box()!.left - pad : null"
          [style.width.px]="box() ? box()!.width + pad * 2 : null"
          [style.height.px]="box() ? box()!.height + pad * 2 : null"
          [style.box-shadow]="box() ? '0 0 0 200vmax rgba(10, 10, 11, 0.62)' : null"
        ></div>
        <div
          #card
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="text.label"
          aria-describedby="tour-text"
          tabindex="-1"
          [style.top.px]="place().kind === 'float' ? floatTop() : null"
          [style.left.px]="place().kind === 'float' ? floatLeft() : null"
          [class]="'fixed flex flex-col gap-3 rounded-lg bg-white p-5 text-ink shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55)] outline-none ' + cardPosition()"
        >
          <div class="flex items-center justify-between gap-3">
            <span class="text-[0.75rem] font-semibold tracking-[0.12em] text-blue-strong uppercase">{{ text.counter(index + 1, api().total) }}</span>
            <button type="button" (click)="api().close()" class="cursor-pointer rounded-sm px-2 py-1 text-[0.8rem] font-semibold text-muted hover:bg-mist">{{ text.skip }}</button>
          </div>
          @for (k of [index]; track k) {
            <div class="flex animate-[fade-in_240ms_ease-out_both] flex-col gap-1.5">
              <p class="font-display text-[1.15rem] font-bold">{{ step.title }}</p>
              <p id="tour-text" class="text-[0.925rem] leading-snug text-muted">{{ step.text }}</p>
            </div>
          }
          <div class="flex items-center justify-between gap-3 pt-1">
            <ol class="m-0 flex list-none gap-1.5 p-0" aria-hidden="true">
              @for (n of dots(); track n) {
                <li [class]="'h-1.5 rounded-full transition-[width,background-color] duration-240 ' + (n === index ? 'w-5 bg-blue' : 'w-1.5 bg-line')"></li>
              }
            </ol>
            <div class="flex gap-2">
              @if (index > 0) {
                <button type="button" (click)="api().back()" class="inline-flex min-h-10 cursor-pointer items-center rounded-md border border-line px-4 font-semibold hover:bg-mist">{{ text.back }}</button>
              }
              <button type="button" (click)="api().next()" class="inline-flex min-h-10 cursor-pointer items-center rounded-md bg-blue px-4 font-semibold text-white hover:bg-blue-strong">
                {{ index === api().total - 1 ? text.finish : text.next }}
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class GuidedTour {
  readonly api = input.required<GuidedTourApi>()
  protected readonly text = tour
  protected readonly pad = PAD
  private readonly cardEl = viewChild<ElementRef<HTMLElement>>('card')
  protected readonly box = useTargetBox(() => this.api().step()?.target ?? null)
  private readonly cardState = useTourCard(() => this.cardEl()?.nativeElement, () => this.api().index())
  protected readonly dots = computed(() => Array.from({ length: this.api().total }, (_, i) => i))
  protected readonly place = computed(() =>
    placeTourCard(this.box(), this.cardState.size(), IS_BROWSER ? { width: window.innerWidth, height: window.innerHeight } : { width: 1280, height: 800 }),
  )
  protected readonly floatTop = computed(() => {
    const p = this.place()
    return p.kind === 'float' ? p.top : 0
  })
  protected readonly floatLeft = computed(() => {
    const p = this.place()
    return p.kind === 'float' ? p.left : 0
  })
  protected readonly cardPosition = computed(() =>
    this.place().kind === 'sheet'
      ? 'right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] left-4'
      : 'w-90 transition-[top,left] duration-320 ease-brand',
  )

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
    const document = inject(DOCUMENT)
    // Solo en el navegador y ya hidratado: el HTML del servidor lo deja en su lugar original.
    afterNextRender(() => document.body.appendChild(host))
  }
}
