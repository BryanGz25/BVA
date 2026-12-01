import { clientSite, type SiteExtras } from '../../content/es'
import { galleryImages, isExampleTestimonial } from '../../utils/siteModel'
import type { SiteStyle } from './siteStyles'

type SectionProps = { extras: SiteExtras; style: SiteStyle }

/** "Nosotros": historia del negocio y tres puntos fuertes. */
export function SiteAbout({ extras, style }: SectionProps) {
  const { about } = extras
  return (
    <div className={`grid gap-6 bg-white @2xl:grid-cols-[1.2fr_1fr] ${style.section}`}>
      <div className="flex flex-col gap-3">
        <span className={style.eyebrow}>{clientSite.aboutEyebrow}</span>
        <p className={style.title}>{about.title}</p>
        <p className="leading-relaxed text-muted">{about.text}</p>
      </div>
      <ul className="m-0 flex list-none flex-col justify-center gap-2.5 p-0">
        {about.highlights.map((h) => (
          <li
            key={h}
            className={`flex items-center gap-3 p-3.5 text-[0.9rem] font-semibold text-ink ${style.card}`}
          >
            <span
              aria-hidden="true"
              className="grid size-6 shrink-0 place-items-center rounded-full bg-(--pv-accent) text-[0.7rem] text-(--pv-on-accent)"
            >
              ✓
            </span>
            {h}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Opiniones de clientes con su calificación. */
export function SiteTestimonials({ extras, style }: SectionProps) {
  return (
    <div className={`flex flex-col gap-6 ${style.alt} ${style.section}`}>
      <p className={style.title}>{clientSite.testimonialsTitle}</p>
      <ul className="m-0 grid list-none gap-3 p-0 @2xl:grid-cols-3">
        {extras.testimonials.map((t) => (
          <li key={t.name} className={`flex flex-col gap-3 bg-white p-5 ${style.card}`}>
            <div className="flex items-center justify-between gap-2">
              <span aria-label={clientSite.starsLabel} className="text-[0.85rem] tracking-[0.15em] text-[#f59e0b]">
                ★★★★★
              </span>
              {isExampleTestimonial(t.text) && (
                <span className="rounded-full border border-line bg-mist px-2 py-0.5 text-[0.7rem] font-bold tracking-wide text-muted uppercase">
                  {clientSite.exampleBadge}
                </span>
              )}
            </div>
            <p className="text-[0.9rem] leading-relaxed text-ink">«{t.text}»</p>
            <p className="mt-auto text-[0.8rem] font-semibold text-muted">{t.name}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Galería de fotos del negocio. */
export function SiteGallery({ extras, style, template = '' }: SectionProps & { template?: string }) {
  const images = galleryImages(extras.gallery.length, template)
  return (
    <div className={`flex flex-col gap-6 bg-white ${style.section}`}>
      <p className={style.title}>{clientSite.galleryTitle}</p>
      <ul className="m-0 grid list-none grid-cols-2 gap-2.5 p-0 @3xl:grid-cols-4">
        {extras.gallery.map((caption, i) => (
          <li
            key={caption}
            className="group relative aspect-square overflow-hidden rounded-md bg-mist"
          >
            {images[i] ? (
              <img
                src={images[i] ?? ''}
                alt={caption}
                loading="lazy"
                className="size-full object-cover transition-transform duration-[520ms] group-hover:scale-105"
              />
            ) : (
              <span className="block size-full bg-[linear-gradient(135deg,var(--pv-accent),#0a0a0b)]" />
            )}
            <span className="absolute inset-x-0 bottom-0 bg-[linear-gradient(0deg,rgba(10,10,11,0.75),transparent)] px-3 py-2 text-[0.75rem] font-semibold text-white">
              {caption}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Preguntas frecuentes que se abren y cierran. */
export function SiteFaq({ extras, style }: SectionProps) {
  return (
    <div className={`flex flex-col gap-5 ${style.alt} ${style.section}`}>
      <p className={style.title}>{clientSite.faqTitle}</p>
      <div className="flex flex-col gap-2">
        {extras.faq.map((f) => (
          <details key={f.q} className={`group bg-white px-4 py-3 ${style.card}`}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold text-ink [&::-webkit-details-marker]:hidden">
              {f.q}
              <span
                aria-hidden="true"
                className="text-(--pv-accent) transition-transform duration-[200ms] group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="mt-2 text-[0.9rem] leading-relaxed text-muted">{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  )
}

/** Novedades o blog (plan Premium). */
export function SiteNews({ extras, style }: SectionProps) {
  return (
    <div className={`flex flex-col gap-6 bg-white ${style.section}`}>
      <p className={style.title}>{clientSite.newsTitle}</p>
      <ul className="m-0 grid list-none gap-3 p-0 @2xl:grid-cols-2">
        {extras.news.map((n) => (
          <li key={n.title} className={`flex flex-col gap-2 p-5 ${style.card}`}>
            <span className={style.eyebrow}>{n.date}</span>
            <p className="font-(family-name:--pv-font) text-[1.15rem] font-bold text-ink">
              {n.title}
            </p>
            <p className="text-[0.9rem] text-muted">{n.text}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
