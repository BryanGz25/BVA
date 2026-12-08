import { ChangeDetectionStrategy, Component, ElementRef, computed, input, output, viewChild } from '@angular/core'
import { Button } from '../ui/button'
import { PreviewSite } from '../clientSite/preview-site'
import { useInView } from '../../hooks/useInView'
import { exampleSite, exampleTarget } from '../../utils/gallery'
import { exampleText } from '../../utils/galleryText'
import { gallery } from '../../content/es'
import type { GalleryExample } from '../../config/gallery'

/**
 * Tarjeta de un ejemplo: miniatura en vivo (la página real reducida, que se dibuja solo al
 * acercarse a la pantalla), qué es y dos acciones: verla en grande o empezar desde ella.
 * `first`: la primera tarjeta lleva las marcas del recorrido guiado.
 */
@Component({
  selector: 'bva-gallery-card',
  imports: [Button, PreviewSite],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <li [attr.data-tour]="first() ? 'ejemplo' : null" class="flex flex-col overflow-hidden rounded-lg border border-line bg-white transition-[transform,box-shadow] duration-220 ease-brand hover:-translate-y-1 hover:shadow-[0_24px_60px_-30px_rgba(10,10,11,0.35)]">
      <!-- Se observa el recuadro (siempre mide 240 px), no la página reducida, que vacía mide 0. -->
      <div #box class="relative h-60 shrink-0 overflow-hidden border-b border-line bg-mist">
        <div aria-hidden="true" inert class="pointer-events-none absolute top-0 left-0 w-[333.4%] origin-top-left scale-[0.3]">
          @if (near()) {
            <bva-preview-site [site]="site()" />
          }
        </div>
        <button type="button" (click)="view.emit(example().id)" [attr.aria-label]="text.view + ': ' + t().name" class="group absolute inset-0 flex cursor-zoom-in items-end justify-center">
          <span class="w-full bg-[linear-gradient(transparent,rgba(10,10,11,0.55))] pt-10 pb-3 text-center text-[0.8rem] font-semibold text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">{{ text.view }} ⤢</span>
        </button>
      </div>
      <div class="flex flex-1 flex-col gap-2 p-5">
        <div class="flex flex-wrap gap-2 text-[0.72rem] font-semibold">
          <span [class]="'rounded-full px-2.5 py-0.5 ' + (example().kind === 'modular' ? 'bg-blue text-white' : 'bg-ink text-white')">{{ t().kind }}</span>
          <span class="rounded-full bg-mist px-2.5 py-0.5">{{ t().business }}</span>
        </div>
        <h3 class="text-[1.15rem]">{{ t().name }}</h3>
        <p class="text-[0.85rem] text-muted">{{ t().layout }} · {{ t().detail }}</p>
        <div class="mt-auto flex flex-wrap gap-2 pt-3">
          <!-- Sin cortar el texto: si no caben juntos, «Ver en grande» baja a su propia fila. -->
          <bva-button [to]="target().to" [state]="target().state" [dataTour]="first() ? 'usar' : undefined" className="flex-1 whitespace-nowrap">{{ text.use }}</bva-button>
          <bva-button variant="secondary" (click)="view.emit(example().id)" className="flex-1 whitespace-nowrap">{{ text.view }}</bva-button>
        </div>
      </div>
    </li>
  `,
})
export class GalleryCard {
  readonly example = input.required<GalleryExample>()
  readonly first = input(false)
  readonly view = output<string>()
  private readonly box = viewChild<ElementRef<HTMLElement>>('box')
  protected readonly near = useInView(() => this.box()?.nativeElement, { rootMargin: '300px', once: true })
  protected readonly text = gallery
  protected readonly t = computed(() => exampleText(this.example()))
  protected readonly target = computed(() => exampleTarget(this.example()))
  protected readonly site = computed(() => exampleSite(this.example()))
}
