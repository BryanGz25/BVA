import { ChangeDetectionStrategy, Component, OnDestroy, computed, inject } from '@angular/core'
import { RouterOutlet } from '@angular/router'
import { SiteHeader } from './site-header'
import { SiteFooter } from './site-footer'
import { ErrorScreen } from './error-screen'
import { CookieNotice } from './cookie-notice'
import { WhatsappButton } from '../contact/whatsapp-button'
import { AccessibilityButton } from './accessibility-button'
import { SiteBackground } from '../three/site-background'
import { useHashScroll } from '../../hooks/useHashScroll'
import { useLocation } from '../../hooks/useRouter'
import { showsScene } from '../../config/routes'
import { layout } from '../../content/es'
import { isPrivatePath } from '../../routing/paths'
import { usePageVisits } from '../../hooks/usePageVisits'
import { ErrorBoundary } from '../../app/error-boundary'
import { NavigationState } from '../../app/navigation-state'
import { PageLoader } from '../ui/page-loader'
import { Skeleton } from '../ui/skeleton'
import { SeasonalDecor } from '../decor/seasonal-decor'
import { useSiteDecor } from '../../hooks/useSiteDecor'

/**
 * Encabezado, contenido de la ruta y pie de página. Si una página falla, el resto sigue visible.
 * Las zonas con sesión (panel de administración) no llevan el pie de página público.
 */
@Component({
  selector: 'bva-public-layout',
  imports: [RouterOutlet, SiteHeader, SiteFooter, ErrorScreen, CookieNotice, WhatsappButton, AccessibilityButton, SiteBackground, PageLoader, Skeleton, SeasonalDecor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex min-h-screen flex-col' },
  template: `
    <a
      class="absolute -top-25 left-4 z-100 rounded-md bg-blue px-4 py-3 font-semibold text-white no-underline focus:top-4"
      href="#contenido"
      (click)="skip($event)"
      >{{ text.skipToContent }}</a
    >
    <bva-site-background [scene]="scene()" />
    <bva-site-header />
    @if (!isPrivate()) {
      <bva-seasonal-decor [season]="season()" placement="below-header" />
    }
    <main id="contenido" tabindex="-1" class="flex-1 outline-none">
      @if (boundary.error()) {
        <bva-error-screen />
      } @else {
        @if (navigation.loading() && !navigation.rendered()) {
          <bva-page-loader [page]="true" />
        }
        <router-outlet />
      }
    </main>
    @if (!isPrivate()) {
      <!-- El pie baja y se hidrata al acercarse; su esqueleto ya ocupa el lugar del contentinfo. -->
      @defer (on viewport; hydrate on viewport) {
        <div><bva-site-footer /></div>
      } @placeholder {
        <footer class="block"><bva-skeleton shape="footer" tone="dark" /></footer>
      }
    }
    <bva-whatsapp-button />
    <bva-accessibility-button />
    <bva-cookie-notice />
  `,
})
export class PublicLayout implements OnDestroy {
  protected readonly boundary = inject(ErrorBoundary)
  protected readonly navigation = inject(NavigationState)
  protected readonly text = layout
  private readonly location = useLocation()
  protected readonly scene = computed(() => showsScene(this.location.pathname()))
  protected readonly isPrivate = computed(() => isPrivatePath(this.location.pathname()))
  /** Festividad de la web de BVA (nunca en los paneles). */
  protected readonly season = useSiteDecor()

  constructor() {
    useHashScroll() // enlaces con ancla (/#proceso): desplazamiento al destino
    usePageVisits() // cuenta las visitas para los gráficos del panel de BVA
    this.boundary.layoutHandles.set(true)
  }

  ngOnDestroy() {
    this.boundary.layoutHandles.set(false)
  }

  /** El enlace "saltar al contenido" mueve el foco sin cambiar la ruta del enrutador. */
  protected skip(event: Event) {
    event.preventDefault()
    document.getElementById('contenido')?.focus()
  }
}
