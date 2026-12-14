import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { BrandLoader } from './brand-loader'

/**
 * Carga de página: esqueleto con la forma típica (título + tarjetas) para que el contenido no "salte".
 * `fullScreen` (arranque de la app) centra un indicador; `page` añade el contenedor y márgenes.
 */
@Component({
  selector: 'bva-page-loader',
  imports: [BrandLoader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (fullScreen()) {
      <div class="grid min-h-screen place-items-center bg-ink">
        <bva-brand-loader size="lg" tone="light" />
      </div>
    } @else {
      <div
        role="status"
        class="flex min-h-[60vh] flex-col gap-4 py-24 animate-fade-in bg-white shadow-[0_0_0_100vmax_var(--color-white)] [clip-path:inset(0_-100vmax)]"
        [class.page-container]="page()"
      >
        <span class="sr-only">Cargando</span>
        <div class="skeleton h-3.5 w-30" aria-hidden="true"></div>
        <div class="skeleton h-11 w-[min(60%,520px)]" aria-hidden="true"></div>
        <div class="skeleton h-5 w-[min(45%,420px)]" aria-hidden="true"></div>
        <div class="mt-6 grid grid-cols-3 gap-6 max-[760px]:grid-cols-1" aria-hidden="true">
          @for (i of [0, 1, 2]; track i) {
            <div class="skeleton h-40"></div>
          }
        </div>
      </div>
    }
  `,
})
export class PageLoader {
  readonly fullScreen = input(false)
  readonly page = input(false)
}
