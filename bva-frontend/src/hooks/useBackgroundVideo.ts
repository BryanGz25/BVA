import { useEffect, useRef, useState, type RefObject } from 'react'
import { useInView } from './useInView'
import { useReducedMotion } from '../context/MotionContext'

type BackgroundVideo = { src: string | null; mobileSrc?: string | null; poster?: string }

type NetworkConnection = { saveData?: boolean; effectiveType?: string }

/** true si la persona activó "ahorro de datos" o tiene una conexión muy lenta. */
const prefersLowData = () => {
  const connection = (navigator as Navigator & { connection?: NetworkConnection }).connection
  return Boolean(connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType ?? ''))
}

/** Celulares reciben la versión liviana del video si existe. */
const isSmallScreen = () => window.matchMedia?.('(max-width: 720px)').matches

export type BackgroundVideoState = {
  containerRef: RefObject<HTMLDivElement>
  videoRef: RefObject<HTMLVideoElement>
  src: string | null
  status: 'idle' | 'ready' | 'failed'
  onReady: () => void
  onFail: () => void
}

/**
 * Estado de un video decorativo de fondo.
 * - No descarga nada hasta que la sección está cerca de la pantalla.
 * - Se reproduce solo mientras se ve y se pausa al salir.
 * - Con "reducir movimiento" o ahorro de datos no se carga: queda el póster o el respaldo.
 */
export function useBackgroundVideo(video: BackgroundVideo | undefined): BackgroundVideoState {
  const [containerRef, inView] = useInView<HTMLDivElement>({ rootMargin: '200px' })
  const videoRef = useRef<HTMLVideoElement>(null)
  const reduced = useReducedMotion()
  const [requested, setRequested] = useState(false)
  const [status, setStatus] = useState<'idle' | 'ready' | 'failed'>('idle')
  const [fullOnly, setFullOnly] = useState(false)

  const disabled = !video?.src || reduced || prefersLowData()
  if (inView && !requested && !disabled) setRequested(true)

  useEffect(() => {
    const element = videoRef.current
    if (!element || status !== 'ready') return
    if (inView) element.play().catch(() => {})
    else element.pause()
  }, [inView, status])

  // Celulares piden la versión móvil; si falla, se intenta la normal antes de rendirse.
  const mobile = !fullOnly && isSmallScreen() ? video?.mobileSrc : null
  const src = requested ? (mobile || video?.src || null) : null

  return {
    containerRef,
    videoRef,
    src,
    status: disabled ? 'failed' : status,
    onReady: () => setStatus('ready'),
    onFail: () => (mobile ? setFullOnly(true) : setStatus('failed')),
  }
}
