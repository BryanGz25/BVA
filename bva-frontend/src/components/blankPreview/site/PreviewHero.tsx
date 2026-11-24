import { coverImage, type Draft } from '../../../utils/blankPreview'

type PreviewHeroProps = { draft: Draft; coverUrl: string | null }

/** Portada del sitio del cliente: foto (de ejemplo o propia, o degradado), frase, descripción y botón. */
export default function PreviewHero({ draft, coverUrl }: PreviewHeroProps) {
  const src = draft.cover === 'propia' ? coverUrl : coverImage(draft.cover)
  return (
    <div className="relative isolate overflow-hidden bg-ink px-5 py-14 text-white @2xl:px-10 @2xl:py-24">
      {src ? (
        <>
          <img key={src} src={src} alt="" className="absolute inset-0 -z-10 size-full object-cover animate-[fade-in_600ms_ease-out_both]" />
          <span aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(10,10,11,0.85),rgba(10,10,11,0.45))]" />
        </>
      ) : (
        <span
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.18),transparent_45%),linear-gradient(135deg,var(--pv-accent),#0a0a0b_120%)] transition-[background] duration-[520ms]"
        />
      )}
      <div className="flex max-w-[34rem] flex-col items-start gap-4">
        <p className="font-(family-name:--pv-font) text-[clamp(1.75rem,6cqi,3rem)] leading-[1.08] font-bold tracking-[-0.02em] break-words">
          {draft.headline || '—'}
        </p>
        {draft.lead && <p className="text-[0.95rem] leading-relaxed text-[rgba(255,255,255,0.82)]">{draft.lead}</p>}
        {draft.ctaLabel && (
          <span className="mt-2 inline-flex min-h-11 items-center rounded-md bg-(--pv-accent) px-5 text-[0.9rem] font-semibold text-(--pv-on-accent) shadow-[0_10px_30px_-10px_var(--pv-accent)] transition-colors duration-[520ms]">
            {draft.ctaLabel}
          </span>
        )}
      </div>
    </div>
  )
}
