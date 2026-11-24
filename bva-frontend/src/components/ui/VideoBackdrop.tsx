import type { ReactNode } from 'react'
import { useBackgroundVideo } from '../../hooks/useBackgroundVideo'

type Veil = 'left' | 'center' | 'bottom'

type VideoBackdropProps = {
  video?: { src: string | null; mobileSrc?: string | null; poster?: string }
  /** Dónde va el texto: el velo oscurece esa zona. */
  veil?: Veil
  fallback?: ReactNode
}

// Velos de oscurecido + tinte de acento. La variante dice dónde va el texto.
const VEIL_CLASS: Record<Veil, string> = {
  left: 'bg-[linear-gradient(90deg,rgba(10,10,11,0.92)_0%,rgba(10,10,11,0.7)_45%,rgba(10,10,11,0.35)_100%),linear-gradient(0deg,var(--color-ink)_0%,transparent_28%),linear-gradient(135deg,rgba(var(--accent-rgb),0.28),transparent_60%)]',
  center:
    'bg-[radial-gradient(ellipse_at_center,rgba(10,10,11,0.55)_0%,rgba(10,10,11,0.88)_75%),linear-gradient(0deg,var(--color-ink)_0%,transparent_25%),linear-gradient(180deg,rgba(var(--accent-rgb),0.22),transparent_55%)]',
  bottom:
    'bg-[linear-gradient(0deg,rgba(10,10,11,0.95)_0%,rgba(10,10,11,0.6)_55%,rgba(10,10,11,0.4)_100%),linear-gradient(120deg,rgba(var(--accent-rgb),0.25),transparent_50%)]',
}

/**
 * Video decorativo detrás de una sección, con un velo oscuro para que el texto se lea.
 * Va como primer hijo de una sección con position: relative.
 * Si el video no existe, falla o la persona pidió reducir movimiento, muestra `fallback`
 * (por ejemplo la escena 3D que ya tenía la sección).
 */
export default function VideoBackdrop({ video, veil = 'left', fallback = null }: VideoBackdropProps) {
  const { containerRef, videoRef, src, status, onReady, onFail } = useBackgroundVideo(video)

  if (status === 'failed') return fallback

  const shown = status === 'ready' ? 'opacity-100 [transform:scale(1)]' : 'opacity-0 [transform:scale(1.04)]'
  return (
    <div ref={containerRef} className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
      {src && (
        <video
          ref={videoRef}
          className={`absolute inset-0 size-full object-cover [transition:opacity_900ms_var(--ease-brand),transform_2400ms_var(--ease-brand)] [filter:saturate(0.75)_contrast(1.05)_brightness(0.85)] ${shown}`}
          src={src}
          poster={video?.poster}
          muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
          onCanPlay={onReady}
          onError={onFail}
        />
      )}
      <div className={`absolute inset-0 ${VEIL_CLASS[veil]}`} />
    </div>
  )
}
