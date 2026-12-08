import { ChangeDetectionStrategy, Component, ElementRef, input, viewChild } from '@angular/core'
import { useReducedMotion } from '../../context/motion'
import { useScrollVideo } from '../../hooks/useScrollVideo'

/**
 * Portada con video de fondo que avanza y retrocede con el scroll.
 * La sección mide varias pantallas de alto; el video y el contenido quedan fijos ("sticky")
 * mientras se recorre, y el scroll decide en qué segundo del video estamos.
 * Con "reducir movimiento" el video no se mueve y se muestra el póster.
 */
@Component({
  selector: 'bva-scroll-video-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section
      #section
      class="relative h-[280svh] bg-ink text-white motion-reduce:h-svh"
      [attr.id]="sectionId()"
      [attr.aria-labelledby]="labelledby()"
    >
      <div class="sticky top-0 flex h-svh items-center overflow-hidden pt-header">
        <video
          #player
          class="absolute inset-0 size-full object-cover"
          [src]="src()"
          [attr.poster]="poster()"
          [muted]="true"
          playsinline
          [attr.preload]="reduced() ? 'none' : 'auto'"
          [attr.aria-label]="label()"
        ></video>
        <!-- Velo oscuro: mantiene el titular legible sobre cualquier fotograma. -->
        <div
          class="absolute inset-0 bg-[linear-gradient(90deg,rgba(10,10,11,0.9)_0%,rgba(10,10,11,0.55)_55%,rgba(10,10,11,0.2)_100%),linear-gradient(0deg,var(--color-ink)_0%,transparent_30%)]"
          aria-hidden="true"
        ></div>
        <div class="relative z-1 w-full"><ng-content /></div>
      </div>
    </section>
  `,
})
export class ScrollVideoHero {
  readonly src = input.required<string>()
  readonly poster = input<string>()
  /** Describe el video para lectores de pantalla. */
  readonly label = input.required<string>()
  readonly sectionId = input<string>()
  readonly labelledby = input<string>()
  private readonly section = viewChild.required<ElementRef<HTMLElement>>('section')
  private readonly player = viewChild.required<ElementRef<HTMLVideoElement>>('player')
  protected readonly reduced = useReducedMotion()

  constructor() {
    useScrollVideo(
      () => this.section().nativeElement,
      () => this.player().nativeElement,
      () => !this.reduced(),
    )
  }
}
