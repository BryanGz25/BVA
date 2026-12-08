import { ChangeDetectionStrategy, Component, ElementRef, computed, input, output, viewChild } from '@angular/core'
import { Button } from '../ui/button'
import { BrowserWindow } from '../ui/browser-window'
import { FilterChips } from '../ui/filter-chips'
import { PreviewSite } from '../clientSite/preview-site'
import { exampleSite, exampleTarget } from '../../utils/gallery'
import { siteAddress } from '../../utils/blankPreview'
import { exampleText } from '../../utils/galleryText'
import { gallery } from '../../content/es'
import type { GalleryExample } from '../../config/gallery'
import type { ViewerDevice } from '../../hooks/useGallery'

/**
 * Visor en grande de un ejemplo: la página completa, navegable, en computadora o celular, con el
 * botón para empezar desde ella. Es un <dialog> modal: Esc o «Cerrar» lo cierran.
 */
@Component({
  selector: 'bva-gallery-viewer',
  imports: [Button, BrowserWindow, FilterChips, PreviewSite],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <dialog
      #dialog
      (close)="closed.emit()"
      [attr.aria-label]="t() ? text.previewOf(t()!.name) : text.view"
      class="m-auto h-[min(92svh,960px)] w-[min(96vw,1320px)] max-w-none overflow-hidden rounded-lg border-0 bg-mist p-0 text-ink shadow-2xl backdrop:bg-[rgba(10,10,11,0.7)] backdrop:backdrop-blur-sm"
    >
      @if (open(); as ex) {
        @if (t(); as tx) {
          <div class="flex h-full flex-col gap-4 p-5 max-[520px]:p-3">
            <header class="flex flex-wrap items-center justify-between gap-3">
              <div class="flex min-w-0 flex-col">
                <span class="text-[0.75rem] font-semibold tracking-[0.12em] text-blue-strong uppercase">{{ tx.kind }} · {{ tx.business }}</span>
                <p class="font-display text-[1.25rem] font-bold">{{ tx.name }}</p>
                <p class="text-[0.8rem] text-muted">{{ tx.layout }} · {{ tx.detail }}</p>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <bva-filter-chips [options]="devices" [value]="device()" (changed)="deviceChange.emit($any($event))" [label]="text.device" />
                <bva-button [to]="target()!.to" [state]="target()!.state">{{ text.use }}</bva-button>
                <bva-button variant="secondary" (click)="closed.emit()">{{ text.close }}</bva-button>
              </div>
            </header>
            <bva-browser-window [url]="address()" [live]="true" [label]="text.previewOf(tx.name)" [className]="'w-full transition-[max-width] duration-420 ease-brand ' + (device() === 'celular' ? 'max-w-100' : 'max-w-none')">
              <bva-preview-site [site]="site()!" />
            </bva-browser-window>
          </div>
        }
      }
    </dialog>
  `,
})
export class GalleryViewer {
  readonly open = input<GalleryExample | null>(null)
  readonly device = input.required<ViewerDevice>()
  /** El `<dialog>` nativo, para que el hook de la galería lo abra y lo cierre. */
  readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog')
  readonly deviceChange = output<ViewerDevice>()
  readonly closed = output<void>()
  protected readonly text = gallery
  protected readonly devices: { id: ViewerDevice; label: string }[] = [
    { id: 'computadora', label: gallery.desktop },
    { id: 'celular', label: gallery.mobile },
  ]
  protected readonly t = computed(() => {
    const ex = this.open()
    return ex ? exampleText(ex) : null
  })
  protected readonly target = computed(() => {
    const ex = this.open()
    return ex ? exampleTarget(ex) : null
  })
  protected readonly site = computed(() => {
    const ex = this.open()
    return ex ? exampleSite(ex) : null
  })
  protected readonly address = computed(() => {
    const ex = this.open()
    const tx = this.t()
    return ex && tx ? siteAddress(tx.name, ex.plan ?? 'negocio') : ''
  })
}
