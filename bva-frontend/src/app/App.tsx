import { Suspense } from 'react'
import { useLocation } from 'react-router-dom'
import Providers from './providers'
import AppRouter from '../routing/AppRouter'
import ErrorBoundary from '../components/layout/ErrorBoundary'
import PageLoader from '../components/ui/PageLoader'
import { usePageVisits } from '../hooks/usePageVisits'
import { usePricingVersion } from '../hooks/usePricingVersion'

/**
 * Barrera de último nivel: si una página falla, se muestra un aviso y no una pantalla en blanco.
 * Si llegan precios distintos de los que se estaban mostrando, la página se vuelve a dibujar.
 */
function SafeRoutes() {
  const { pathname } = useLocation()
  const pricing = usePricingVersion()
  usePageVisits()
  return (
    <ErrorBoundary key={pricing} resetKey={pathname}>
      <Suspense fallback={<PageLoader fullScreen />}>
        <AppRouter />
      </Suspense>
    </ErrorBoundary>
  )
}

export default function App() {
  return (
    <Providers>
      <SafeRoutes />
    </Providers>
  )
}
