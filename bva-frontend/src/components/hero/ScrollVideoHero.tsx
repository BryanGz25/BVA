import { useRef, type ReactNode } from 'react'
import { useReducedMotion } from '../../context/MotionContext'
import { useScrollVideo } from '../../hooks/useScrollVideo'

type ScrollVideoHeroProps = {
  src: string
  poster?: string
  /** Describe el video para lectores de pantalla. */
  label: string
  /** Contenido que va encima del video. */
  children: ReactNode
  id?: string
  'aria-labelledby'?: string
}

/**
 * Portada con video de fondo que avanza y retrocede con el scroll.
 * La sección mide varias pantallas de alto; el video y el contenido quedan fijos ("sticky")
 * mientras se recorre, y el scroll decide en qué segundo del video estamos.
 * Con "reducir movimiento" el video no se mueve y se muestra el póster.
 */
export default function ScrollVideoHero({ src, poster, label, children, ...sectionProps }: ScrollVideoHeroProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const reduced = useReducedMotion()
  useScrollVideo(sectionRef, videoRef, { enabled: !reduced })

  return (
    <section ref={sectionRef} className="relative h-[280svh] bg-ink text-white motion-reduce:h-svh" {...sectionProps}>
      <div className="sticky top-0 flex h-svh items-center overflow-hidden pt-header">
        <video
          ref={videoRef}
          className="absolute inset-0 size-full object-cover"
          src={src}
          poster={poster}
          muted
          playsInline
          preload={reduced ? 'none' : 'auto'}
          aria-label={label}
        />
        {/* Velo oscuro: mantiene el titular legible sobre cualquier fotograma. */}
        <div
          className="absolute inset-0 bg-[linear-gradient(90deg,rgba(10,10,11,0.9)_0%,rgba(10,10,11,0.55)_55%,rgba(10,10,11,0.2)_100%),linear-gradient(0deg,var(--color-ink)_0%,transparent_30%)]"
          aria-hidden="true"
        />
        <div className="relative z-[1] w-full">{children}</div>
      </div>
    </section>
  )
}
