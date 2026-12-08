import { effect, signal } from '@angular/core'
import { useInView } from './useInView'
import { useReducedMotion } from '../context/motion'
import { IS_BROWSER } from '../utils/browser'

export type BackgroundVideo = { src: string | null; mobileSrc?: string | null; poster?: string }

type NetworkConnection = { saveData?: boolean; effectiveType?: string }

/** true si la persona activó "ahorro de datos" o tiene una conexión muy lenta. */
const prefersLowData = () => {
  if (!IS_BROWSER) return false
  const connection = (navigator as Navigator & { connection?: NetworkConnection }).connection
  return Boolean(connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType ?? ''))
}

/** Celulares reciben la versión liviana del video si existe. */
const isSmallScreen = () => IS_BROWSER && window.matchMedia?.('(max-width: 720px)').matches

/**
 * Estado de un video decorativo de fondo.
 * - No descarga nada hasta que la sección está cerca de la pantalla.
 * - Se reproduce solo mientras se ve y se pausa al salir.
 * - Con "reducir movimiento" o ahorro de datos no se carga: queda el póster o el respaldo.
 */
export function useBackgroundVideo(
  video: () => BackgroundVideo | undefined,
  container: () => Element | null | undefined,
  videoElement: () => HTMLVideoElement | null | undefined,
) {
  const inView = useInView(container, { rootMargin: '200px' })
  const reduced = useReducedMotion()
  const requested = signal(false)
  const status = signal<'idle' | 'ready' | 'failed'>('idle')
  const fullOnly = signal(false)

  const disabled = () => !video()?.src || reduced() || prefersLowData()

  effect(() => {
    if (inView() && !requested() && !disabled()) requested.set(true)
  })

  effect(() => {
    const element = videoElement()
    if (!element || status() !== 'ready') return
    if (inView()) element.play().catch(() => {})
    else element.pause()
  })

  // Celulares piden la versión móvil; si falla, se intenta la normal antes de rendirse.
  const mobile = () => (!fullOnly() && isSmallScreen() ? video()?.mobileSrc : null)
  const src = () => (requested() ? mobile() || video()?.src || null : null)

  return {
    src,
    status: () => (disabled() ? 'failed' : status()),
    onReady: () => status.set('ready'),
    onFail: () => (mobile() ? fullOnly.set(true) : status.set('failed')),
  }
}
