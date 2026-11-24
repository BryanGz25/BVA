import { lazy, Suspense, useEffect, useState } from 'react'
import SceneErrorBoundary from './SceneErrorBoundary'
import { useReducedMotion } from '../../context/MotionContext'
import { hasWebGL } from '../../utils/webgl'

const BackgroundScene = lazy(() => import('./scenes/BackgroundScene'))

/**
 * Fondo 3D fijo detrás de todo el sitio. Se ve a través de las secciones oscuras.
 * Se carga cuando el navegador queda libre, para no retrasar la primera pintura.
 * Sin WebGL queda el degradado de CSS.
 */
export default function SiteBackground() {
  const reduced = useReducedMotion()
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!hasWebGL()) return undefined
    const schedule = window.requestIdleCallback ?? ((callback: () => void) => setTimeout(callback, 600))
    const cancel = window.cancelIdleCallback ?? clearTimeout
    const id = schedule(() => setReady(true), { timeout: 2000 })
    return () => cancel(id)
  }, [])

  return (
    <div
      className="fixed inset-0 -z-[1] pointer-events-none bg-ink bg-[radial-gradient(60rem_40rem_at_80%_10%,rgba(47,91,255,0.18),transparent_70%),radial-gradient(50rem_40rem_at_0%_100%,rgba(47,91,255,0.12),transparent_70%)] [&_canvas]:animate-[fade-in_1.4s_ease-out_both]"
      aria-hidden="true"
    >
      {ready && (
        <SceneErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <BackgroundScene reduced={reduced} />
          </Suspense>
        </SceneErrorBoundary>
      )}
    </div>
  )
}
