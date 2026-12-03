import PreviewZone from './PreviewZone'
import PreviewHeader from './PreviewHeader'
import { SiteChat, SiteFooter } from './SiteExtrasUi'
import { SITE_STYLES } from './siteStyles'
import WhatsAppIcon from '../ui/WhatsAppIcon'
import { renderSection, type SectionContext } from './sectionRegistry'
import type { SendLead } from '../../hooks/useSiteLead'
import { blankPreview, clientSite } from '../../content/es'
import { useSiteDemo } from '../../hooks/useSiteDemo'
import { whatsappLink, type PreviewZoneId } from '../../utils/blankPreview'
import { hasChat, navFor, sectionsFor, type SiteModel } from '../../utils/siteModel'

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
  /** Sitio real de una empresa: el formulario de contacto envía de verdad (si no, se simula). */
  sendLead?: SendLead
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
  sendLead,
}: PreviewSiteProps) {
  const { draft } = site
  const demo = useSiteDemo(clientSite.chat.greeting)
  const style = SITE_STYLES[site.layout]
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

  const context: SectionContext = { site, style, demo, coverUrl, whatsappHref, zone: zoneProps, sendLead }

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
          {renderSection(id, context)}
        </div>
      ))}
      <SiteFooter draft={draft} demo={demo} withAi={hasChat(site)} />
      {hasChat(site) ? (
        <SiteChat draft={draft} demo={demo} />
      ) : (
        whatsappHref && (
          <div className="pointer-events-none sticky bottom-3 z-10 flex justify-end px-3">
            <span
              aria-hidden="true"
              className="grid size-12 place-items-center rounded-full bg-[#25d366] text-white shadow-lg animate-[rise_420ms_var(--ease-brand)_both]"
            >
              <WhatsAppIcon className="size-7" />
            </span>
          </div>
        )
      )}
    </div>
  )
}
