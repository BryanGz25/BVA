import type { ReactNode } from 'react'
import PreviewZone from './PreviewZone'
import PreviewHero from './PreviewHero'
import PreviewItems from './PreviewItems'
import PreviewContact from './PreviewContact'
import { SiteAbout, SiteFaq, SiteGallery, SiteNews, SiteTestimonials } from './SiteContentSections'
import { SiteBooking } from './SiteBooking'
import SiteLead from './SiteLead'
import { SiteRooms } from './SiteRooms'
import type { SendLead } from '../../hooks/useSiteLead'
import { SitePromo } from './SiteExtrasUi'
import type { SiteStyle } from './siteStyles'
import type { useSiteDemo } from '../../hooks/useSiteDemo'
import type { PreviewZoneId } from '../../utils/blankPreview'
import type { SectionId, SiteModel } from '../../utils/siteModel'

/** Todo lo que una sección necesita para dibujarse. */
export type SectionContext = {
  site: SiteModel
  style: SiteStyle
  demo: ReturnType<typeof useSiteDemo>
  coverUrl: string | null
  whatsappHref: string | null
  /** Solo en el sitio real: envía la solicitud a la empresa. Sin ella, el formulario es de demostración. */
  sendLead?: SendLead
  /** Props de la zona editable (resaltado y botón «Editar …» del asistente). */
  zone: (id: PreviewZoneId) => Omit<Parameters<typeof PreviewZone>[0], 'children'>
}

/**
 * Registro de secciones de la página pública: una entrada por sección. Para sumar una sección
 * nueva se agrega aquí su componente (y su bloque en config/blocks.ts si es de la página blanca).
 */
const SECTIONS: Readonly<Record<SectionId, (c: SectionContext) => ReactNode>> = {
  promo: (c) => <SitePromo extras={c.site.extras} />,
  hero: (c) => (
    <PreviewZone {...c.zone('hero')}>
      <PreviewHero draft={c.site.draft} coverUrl={c.coverUrl} layout={c.site.layout} />
    </PreviewZone>
  ),
  items: (c) => (
    <PreviewZone {...c.zone('items')}>
      <PreviewItems draft={c.site.draft} layout={c.site.layout} />
    </PreviewZone>
  ),
  shop: (c) => (
    <PreviewZone {...c.zone('items')}>
      <PreviewItems draft={c.site.draft} layout={c.site.layout} shop={c.demo} />
    </PreviewZone>
  ),
  contact: (c) => (
    <PreviewZone {...c.zone('contact')}>
      <PreviewContact draft={c.site.draft} whatsappHref={c.whatsappHref} style={c.style} />
    </PreviewZone>
  ),
  about: (c) => <SiteAbout extras={c.site.extras} style={c.style} />,
  testimonials: (c) => <SiteTestimonials extras={c.site.extras} style={c.style} />,
  gallery: (c) => <SiteGallery extras={c.site.extras} style={c.style} template={c.site.draft.template} />,
  faq: (c) => <SiteFaq extras={c.site.extras} style={c.style} />,
  news: (c) => <SiteNews extras={c.site.extras} style={c.style} />,
  booking: (c) => <SiteBooking style={c.style} demo={c.demo} draft={c.site.draft} />,
  rooms: (c) => <SiteRooms style={c.style} demo={c.demo} extras={c.site.extras} />,
  lead: (c) => <SiteLead style={c.style} demo={c.demo} businessName={c.site.draft.name.trim() || '—'} send={c.sendLead} />,
}

export const renderSection = (id: SectionId, context: SectionContext): ReactNode => SECTIONS[id](context)
