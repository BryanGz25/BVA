import {
  ApplicationConfig,
  ErrorHandler,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core'
import { provideRouter, withInMemoryScrolling, withNavigationErrorHandler } from '@angular/router'
import { inject } from '@angular/core'
import { routes } from './app.routes'
import { LocationService } from '../hooks/useRouter'
import { BoundaryErrorHandler, ErrorBoundary } from './error-boundary'
import { provideClientHydration, withIncrementalHydration } from '@angular/platform-browser'

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: ErrorHandler, useClass: BoundaryErrorHandler },
    // Debe existir desde el arranque: sigue las navegaciones y su estado antes de que las páginas se creen.
    provideAppInitializer(() => void inject(LocationService)),
    provideRouter(
      routes,
      // El desplazamiento a anclas (/#proceso) y al inicio lo maneja useHashScroll (con espera de carga).
      withInMemoryScrolling({ anchorScrolling: 'disabled', scrollPositionRestoration: 'disabled' }),
      withNavigationErrorHandler((event) => inject(ErrorBoundary).report(event.error)),
    ),
    // Hidratación por partes: cada bloque @defer (hydrate on …) descarga su código solo cuando hace falta.
    provideClientHydration(withIncrementalHydration()),
  ],
}
