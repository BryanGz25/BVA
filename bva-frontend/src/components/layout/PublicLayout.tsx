import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import SiteHeader from './SiteHeader'
import SiteFooter from './SiteFooter'
import ErrorBoundary from './ErrorBoundary'
import PageLoader from '../ui/PageLoader'
import WhatsAppButton from '../contact/WhatsAppButton'
import CookieNotice from './CookieNotice'
import SiteBackground from '../three/SiteBackground'
import SeasonalDecor from '../ui/SeasonalDecor'
import { useSiteDecor } from '../../hooks/useSiteDecor'
import { useHashScroll } from '../../hooks/useHashScroll'
import { showsScene } from '../../config/routes'
import { layout } from '../../content/es'
import { isPrivatePath } from '../../routing/paths'

/**
 * Encabezado, contenido de la ruta y pie de página. Si una página falla, el resto sigue visible.
 * Las zonas con sesión (panel de administración) no llevan el pie de página público.
 */
export default function PublicLayout() {
  const { pathname } = useLocation()
  useHashScroll() // enlaces con ancla (/#proceso): desplazamiento al destino
  const season = useSiteDecor()

  return (
    <div className="flex min-h-screen flex-col">
      <a
        className="absolute -top-25 left-4 z-100 rounded-md bg-blue px-4 py-3 font-semibold text-white no-underline focus:top-4"
        href="#contenido"
      >
        {layout.skipToContent}
      </a>
      <SiteBackground scene={showsScene(pathname)} />
      <SiteHeader />
      {/* Decoración de temporada solo en las páginas públicas, nunca en los paneles. */}
      {!isPrivatePath(pathname) && <SeasonalDecor season={season} placement="below-header" />}
      <main id="contenido" tabIndex={-1} className="flex-1 outline-none">
        <ErrorBoundary resetKey={pathname}>
          <Suspense fallback={<PageLoader page />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      {!isPrivatePath(pathname) && <SiteFooter />}
      <WhatsAppButton />
      <CookieNotice />
    </div>
  )
}
