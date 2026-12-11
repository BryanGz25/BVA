import { ChangeDetectionStrategy, Component, afterNextRender, inject } from '@angular/core'
import { NavigationStart, Router, RouterOutlet } from '@angular/router'
import { ErrorBoundary } from './error-boundary'
import { NavigationState } from './navigation-state'
import { ErrorScreen } from '../components/layout/error-screen'
import { PageLoader } from '../components/ui/page-loader'
import { ThemeService } from '../context/theme'
import { pricingVersion } from '../config/pricing'
import { loadLivePricing } from '../services/pricingService'

/** Raíz de la app: si una página falla se muestra un aviso y no una pantalla en blanco. */
@Component({
  selector: 'bva-root',
  imports: [RouterOutlet, ErrorScreen, PageLoader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (boundary.error() && !boundary.layoutHandles()) {
      <bva-error-screen />
    } @else {
      @if (navigation.loading() && !navigation.rendered()) {
        <bva-page-loader [fullScreen]="true" />
      }
      <!-- Si BVA cambió los precios desde su panel, la página se vuelve a dibujar con los vigentes. -->
      @for (v of [prices()]; track v) {
        <router-outlet />
      }
    }
  `,
})
export class App {
  protected readonly boundary = inject(ErrorBoundary)
  protected readonly navigation = inject(NavigationState)
  protected readonly prices = pricingVersion

  constructor() {
    inject(ThemeService) // carga la marca del cliente y aplica su color de acento
    // Precios vigentes: después de hidratar, para que el HTML prerenderizado coincida.
    afterNextRender(() => void loadLivePricing())
    // Al cambiar de página el error se reinicia.
    inject(Router).events.subscribe((event) => {
      if (event instanceof NavigationStart) this.boundary.reset()
    })
  }
}
