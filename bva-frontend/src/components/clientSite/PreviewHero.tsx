import { coverImage, type Draft } from '../../utils/blankPreview'
import type { SiteLayout } from '../../utils/siteModel'
import { SITE_STYLES } from './siteStyles'

type PreviewHeroProps = { draft: Draft; coverUrl: string | null; layout?: SiteLayout }

const TITLE = 'font-(family-name:--pv-font) leading-[1.06] font-bold tracking-[-0.02em] break-words'

/**
 * Portada del sitio del cliente en tres estilos: clásico (foto de fondo con el texto encima),
 * moderno (texto y foto lado a lado) y editorial (título grande centrado y foto ancha debajo).
 */
export default function PreviewHero({ draft, coverUrl, layout = 'clasico' }: PreviewHeroProps) {
  const src = draft.cover === 'propia' ? coverUrl : coverImage(draft.cover, draft.template)
  const style = SITE_STYLES[layout]
  const media = src ? (
    <img
      key={src}
      src={src}
      alt=""
      className="size-full object-cover animate-[fade-in_600ms_ease-out_both]"
    />
  ) : (
    <span
      aria-hidden="true"
      className="block size-full bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.22),transparent_45%),linear-gradient(135deg,var(--pv-accent),#0a0a0b_130%)]"
    />
  )
  const cta = draft.ctaLabel && (
    <span
      className={`mt-2 inline-flex min-h-11 items-center px-5 text-[0.9rem] font-semibold ${style.button}`}
    >
      {draft.ctaLabel}
    </span>
  )

  if (layout === 'moderno') {
    return (
      <div className="grid items-center gap-8 bg-white px-5 py-12 @2xl:grid-cols-2 @2xl:px-10 @2xl:py-16">
        <div className="flex flex-col items-start gap-4">
          <p className={`${TITLE} text-[clamp(1.9rem,6cqi,3.1rem)] text-ink`}>
            {draft.headline || '—'}
          </p>
          {draft.lead && <p className="text-[0.95rem] leading-relaxed text-muted">{draft.lead}</p>}
          {cta}
        </div>
        <div className="aspect-[4/3] overflow-hidden rounded-[2rem] shadow-[0_30px_60px_-30px_rgba(10,10,11,0.5)]">
          {media}
        </div>
      </div>
    )
  }

  if (layout === 'editorial') {
    return (
      <div className="flex flex-col gap-8 bg-[#faf9f6] px-5 pt-14 @2xl:px-14 @2xl:pt-20">
        <div className="mx-auto flex max-w-[40rem] flex-col items-center gap-4 text-center">
          <span className={style.eyebrow}>{draft.name}</span>
          <p className={`${TITLE} text-[clamp(2.1rem,7cqi,3.8rem)] text-ink`}>
            {draft.headline || '—'}
          </p>
          {draft.lead && <p className="text-[0.95rem] leading-relaxed text-muted">{draft.lead}</p>}
          {cta}
        </div>
        <div className="aspect-[21/9] overflow-hidden">{media}</div>
      </div>
    )
  }

  return (
    <div className="relative isolate overflow-hidden bg-ink px-5 py-14 text-white @2xl:px-10 @2xl:py-24">
      <div className="absolute inset-0 -z-10">{media}</div>
      {src && (
        <span
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(10,10,11,0.85),rgba(10,10,11,0.45))]"
        />
      )}
      <div className="flex max-w-[34rem] flex-col items-start gap-4">
        <p className={`${TITLE} text-[clamp(1.75rem,6cqi,3rem)]`}>{draft.headline || '—'}</p>
        {draft.lead && (
          <p className="text-[0.95rem] leading-relaxed text-[rgba(255,255,255,0.82)]">
            {draft.lead}
          </p>
        )}
        {cta}
      </div>
    </div>
  )
}
