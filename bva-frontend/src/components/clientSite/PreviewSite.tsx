import PreviewZone from './PreviewZone'
import PreviewHeader from './PreviewHeader'
import PreviewHero from './PreviewHero'
import PreviewItems from './PreviewItems'
import PreviewContact from './PreviewContact'
import { SiteAbout, SiteFaq, SiteGallery, SiteNews, SiteTestimonials } from './SiteContentSections'
import { SiteBooking, SiteLead, SiteRooms } from './SiteModuleSections'
import { SiteChat, SiteFooter, SitePromo } from './SiteExtrasUi'
import { SITE_STYLES } from './siteStyles'
import { blankPreview, clientSite } from '../../content/es'
import { useSiteDemo } from '../../hooks/useSiteDemo'
import { whatsappLink, type PreviewZoneId } from '../../utils/blankPreview'
import { hasChat, navFor, sectionsFor, type SectionId, type SiteModel } from '../../utils/siteModel'

type PreviewSiteProps = {
  site: SiteModel
  logoUrl: string | null
  /** Foto propia de portada (solo en memoria). */
  coverUrl: string | null
  /** Zona que se está editando; se resalta. */
  zone: PreviewZoneId | null
  /** Nombre corto del paso actual, para la etiqueta de la zona. */
  stepLabel: string
  /** Al tocar "Editar …" en una zona, el asistente salta al paso que la cambia. */
  onEditZone?: (zone: PreviewZoneId) => void
}

/**
 * Página pública completa de un cliente, con su diseño (clásico, moderno o editorial).
 * Las secciones salen de sectionsFor: en página blanca según el plan, en modular según los
 * módulos activos. Se adapta al ancho del marco (consultas de contenedor).
 */
export default function PreviewSite({
  site,
  logoUrl,
  coverUrl,
  zone,
  stepLabel,
  onEditZone,
}: PreviewSiteProps) {
  const { draft, layout, extras } = site
  const demo = useSiteDemo(clientSite.chat.greeting)
  const style = SITE_STYLES[layout]
  const sections = sectionsFor(site)
  const whatsappHref = whatsappLink(draft.whatsapp, draft.name)
  const shopOn = sections.includes('shop')
  const zoneProps = (id: PreviewZoneId) => ({
    zone: id,
    active: zone === id,
    label: stepLabel,
    editName: blankPreview.guide.zones[id],
    onEdit: onEditZone ? () => onEditZone(id) : undefined,
  })

  const render = (id: SectionId) => {
    switch (id) {
      case 'promo':
        return <SitePromo extras={extras} />
      case 'hero':
        return (
          <PreviewZone {...zoneProps('hero')}>
            <PreviewHero draft={draft} coverUrl={coverUrl} layout={layout} />
          </PreviewZone>
        )
      case 'items':
      case 'shop':
        return (
          <PreviewZone {...zoneProps('items')}>
            <PreviewItems draft={draft} layout={layout} shop={id === 'shop' ? demo : undefined} />
          </PreviewZone>
        )
      case 'contact':
        return (
          <PreviewZone {...zoneProps('contact')}>
            <PreviewContact draft={draft} whatsappHref={whatsappHref} style={style} />
          </PreviewZone>
        )
      case 'about':
        return <SiteAbout extras={extras} style={style} />
      case 'testimonials':
        return <SiteTestimonials extras={extras} style={style} />
      case 'gallery':
        return <SiteGallery extras={extras} style={style} />
      case 'faq':
        return <SiteFaq extras={extras} style={style} />
      case 'news':
        return <SiteNews extras={extras} style={style} />
      case 'booking':
        return <SiteBooking style={style} demo={demo} draft={draft} />
      case 'rooms':
        return <SiteRooms style={style} demo={demo} extras={extras} />
      case 'lead':
        return <SiteLead style={style} demo={demo} />
    }
  }

  return (
    <div className="@container relative min-h-full bg-white font-body text-ink select-text">
      <PreviewZone {...zoneProps('header')} as="header">
        <PreviewHeader
          draft={draft}
          logoUrl={logoUrl}
          nav={navFor(sections)}
          cartCount={shopOn ? demo.cart.length : undefined}
        />
      </PreviewZone>
      {sections.map((id) => (
        <div key={id} data-section={id}>
          {render(id)}
        </div>
      ))}
      <SiteFooter draft={draft} />
      {hasChat(site) ? (
        <SiteChat draft={draft} demo={demo} />
      ) : (
        whatsappHref && (
          <div className="pointer-events-none sticky bottom-3 z-10 flex justify-end px-3">
            <span
              aria-hidden="true"
              className="grid size-12 place-items-center rounded-full bg-[#25d366] text-[1.1rem] text-ink shadow-lg animate-[rise_420ms_var(--ease-brand)_both]"
            >
              ●
            </span>
          </div>
        )
      )}
    </div>
  )
}
