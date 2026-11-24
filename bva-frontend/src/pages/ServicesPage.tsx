import PageHero from '../components/layout/PageHero'
import Button from '../components/ui/Button'
import OfferingsSection from '../components/services/OfferingsSection'
import PricingSection from '../components/pricing/PricingSection'
import CtaBanner from '../components/cta/CtaBanner'
import { PATHS } from '../routing/paths'
import { VIDEOS } from '../config/videos'
import { usePageMeta } from '../hooks/usePageMeta'
import { pages, pricing, services } from '../content/es'

/** /servicios: los dos tipos de página (blanca y modular), planes y precios, y un llamado a la acción. */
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
        <Button to={`${PATHS.services}#planes`} variant="secondary" onDark>
          {pricing.section.heroCta}
        </Button>
      </PageHero>
      <OfferingsSection />
      <PricingSection />
      <CtaBanner />
    </>
  )
}
