import PageHero from '../components/layout/PageHero'
import Button from '../components/ui/Button'
import OfferingsSection from '../components/services/OfferingsSection'
import CtaBanner from '../components/cta/CtaBanner'
import { PATHS } from '../routing/paths'
import { VIDEOS } from '../config/videos'
import { usePageMeta } from '../hooks/usePageMeta'
import { pages, services } from '../content/es'

/** /servicios: los dos tipos de página (blanca y modular) y un llamado a la acción. */
export default function ServicesPage() {
  usePageMeta({ title: pages.services.title, description: pages.services.description })
  return (
    <>
      <PageHero
        eyebrow={services.eyebrow}
        title={pages.services.heroTitle}
        lead={pages.services.heroLead}
        video={VIDEOS.services}
      >
        <Button to={PATHS.contact}>Contáctenos</Button>
      </PageHero>
      <OfferingsSection />
      <CtaBanner />
    </>
  )
}
