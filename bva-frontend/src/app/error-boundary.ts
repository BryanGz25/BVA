import { ErrorHandler, Injectable, Injector, inject, signal } from '@angular/core'

/** true si el error es de una descarga fallida de código (versión nueva publicada, red caída…). */
export const isChunkError = (error: unknown) =>
  /dynamically imported module|Failed to fetch|Importing a module script failed|ChunkLoadError/i.test(
    error instanceof Error ? error.message : String(error),
  )

/**
 * Último error de una pantalla. Sustituye al ErrorBoundary de React: la pantalla de error se muestra
 * en lugar de la página y se reinicia al navegar a otra ruta.
 */
@Injectable({ providedIn: 'root' })
export class ErrorBoundary {
  readonly error = signal<unknown>(null)
  /** El diseño público muestra el aviso dentro de su propio marco; si no está montado, lo hace la raíz. */
  readonly layoutHandles = signal(false)

  report(error: unknown) {
    console.error('[ui] pantalla con error', error)
    this.error.set(error)
  }

  reset() {
    this.error.set(null)
  }
}

/** Todo error no atrapado llega a la pantalla de error en vez de dejar la página en blanco. */
@Injectable()
export class BoundaryErrorHandler implements ErrorHandler {
  private readonly injector = inject(Injector)
  handleError(error: unknown) {
    this.injector.get(ErrorBoundary).report(error)
  }
}
