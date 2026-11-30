import type { ReactNode } from 'react'
import SectionHeading from '../ui/SectionHeading'
import VideoBackdrop from '../ui/VideoBackdrop'
import type { SiteVideo } from '../../config/videos'

type PageHeroProps = {
  eyebrow?: string
  title: string
  lead?: string
  video?: SiteVideo
  /** Más bajo, para páginas de consulta (legales, seguimiento) donde lo importante va debajo. */
  compact?: boolean
  children?: ReactNode
}

/**
 * Cabecera oscura de las páginas internas: eyebrow, título (h1) y descripción.
 * Con `video` (ver config/videos.ts) muestra un video de fondo.
 */
export default function PageHero({ eyebrow, title, lead, video, compact = false, children }: PageHeroProps) {
  return (
    <section
      className={`relative flex ${compact ? 'min-h-[min(44svh,420px)] pb-12' : 'min-h-[min(78svh,720px)] pb-16'} items-center overflow-hidden bg-[linear-gradient(180deg,rgba(10,10,11,0.45),rgba(10,10,11,0.85))] pt-[calc(var(--spacing-header)+4rem)] text-white`}
      aria-labelledby="page-title"
    >
      {video && <VideoBackdrop video={video} veil="left" />}
      <div className="page-container relative z-[1] flex flex-col gap-8 animate-[rise_600ms_var(--ease-brand)_both]">
        <SectionHeading as="h1" id="page-title" eyebrow={eyebrow} title={title} lead={lead} onDark />
        {children && <div className="flex flex-wrap gap-3">{children}</div>}
      </div>
    </section>
  )
}
