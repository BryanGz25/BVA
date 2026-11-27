import PageHero from '../components/layout/PageHero'
import Button from '../components/ui/Button'
import OfferingsSection from '../components/services/OfferingsSection'
import PageChooser from '../components/chooser/PageChooser'
import PricingSection from '../components/pricing/PricingSection'
import CtaBanner from '../components/cta/CtaBanner'
import { PATHS } from '../routing/paths'
import { VIDEOS } from '../config/videos'
import { usePageMeta } from '../hooks/usePageMeta'
import { chooser, pages, pricing, services } from '../content/es'

/** /servicios: los dos tipos de página, la ayuda para elegir, planes y precios, y un llamado a la acción. */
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
        <Button to={`${PATHS.services}#elegir`}>{chooser.heroCta}</Button>
        <Button to={`${PATHS.services}#planes`} variant="secondary" onDark>
          {pricing.section.heroCta}
        </Button>
      </PageHero>
      <OfferingsSection />
      <PageChooser />
      <PricingSection />
      <CtaBanner />
    </>
  )
}
