import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core'
import { PATHS } from '../../routing/paths'
import { errorScreen as text } from '../../content/es'
import { ErrorBoundary, isChunkError } from '../../app/error-boundary'

const BUTTON = 'inline-flex min-h-12 cursor-pointer items-center rounded-md border px-6 font-semibold no-underline'

/**
 * Pantalla que reemplaza a una página con error, para que nunca quede en blanco. Se reinicia
 * al navegar a otra ruta.
 */
@Component({
  selector: 'bva-error-screen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'alert',
    class:
      'page-container grid min-h-[60vh] place-items-center bg-white py-24 text-center shadow-[0_0_0_100vmax_var(--color-white)] [clip-path:inset(0_-100vmax)]',
  },
  template: `
    <div class="flex max-w-md flex-col items-center gap-4">
      <h1 class="text-[1.75rem]">{{ chunk() ? text.chunkTitle : text.title }}</h1>
      <p class="text-[1.0625rem] text-muted">{{ chunk() ? text.chunkText : text.text }}</p>
      <div class="flex flex-wrap justify-center gap-3">
        <button type="button" [class]="button + ' border-blue bg-blue text-white'" (click)="retry()">
          {{ chunk() ? text.reload : text.retry }}
        </button>
        <!-- Enlace normal (recarga completa): la barrera también envuelve al enrutador. -->
        <a [href]="home" [class]="button + ' border-ink bg-transparent text-ink'">{{ text.home }}</a>
      </div>
    </div>
  `,
})
export class ErrorScreen {
  private readonly boundary = inject(ErrorBoundary)
  protected readonly text = text
  protected readonly button = BUTTON
  protected readonly home = PATHS.home
  protected readonly chunk = computed(() => isChunkError(this.boundary.error()))

  protected retry() {
    if (this.chunk()) window.location.reload()
    else this.boundary.reset()
  }
}
