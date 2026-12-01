import PageHero from '../components/layout/PageHero'
import Button from '../components/ui/Button'
import ServicesStory, { CHOICES_ID, STORY_ID } from '../components/story/ServicesStory'
import PathChooser from '../components/story/PathChooser'
import PageChooser from '../components/chooser/PageChooser'
import PricingSection from '../components/pricing/PricingSection'
import CtaBanner from '../components/cta/CtaBanner'
import { PATHS } from '../routing/paths'
import { VIDEOS } from '../config/videos'
import { usePageMeta } from '../hooks/usePageMeta'
import { pages, pricing, story } from '../content/es'

/**
 * /servicios: recorrido «Cómo funciona» con efecto scroll, los tres caminos (blanca, modular o a
 * la medida), la ayuda para elegir, planes y precios, y un llamado a la acción.
 */
export default function ServicesPage() {
  usePageMeta({ title: pages.services.title, description: pages.services.description })
  return (
    <>
      <PageHero
        eyebrow={story.eyebrow}
        title={pages.services.heroTitle}
        lead={pages.services.heroLead}
        video={VIDEOS.services}
      >
        <Button to={`${PATHS.services}#${STORY_ID}`}>{story.title}</Button>
        <Button to={`${PATHS.services}#${CHOICES_ID}`} variant="secondary" onDark>
          {story.toChoices}
        </Button>
        <Button to={`${PATHS.services}#planes`} variant="ghost" className="text-white">
          {pricing.section.heroCta}
        </Button>
      </PageHero>
      <ServicesStory />
      <PathChooser id={CHOICES_ID} />
      <PageChooser />
      <PricingSection />
      <CtaBanner />
    </>
  )
}
