import WizardHero from '../components/layout/WizardHero'
import IdeaBuilder from '../components/customIdea/IdeaBuilder'
import { usePageMeta } from '../hooks/usePageMeta'
import { customIdea, pages } from '../content/es'

const { hero } = customIdea

/** /servicios/a-la-medida: la persona cuenta su idea y recibe una propuesta a la medida. */
export default function CustomIdeaPage() {
  usePageMeta({ title: pages.customIdea.title, description: pages.customIdea.description })
  return (
    <>
      <WizardHero eyebrow={hero.eyebrow} title={hero.title} lead={hero.lead} badges={hero.badges} />
      <section className="bg-mist py-10 pb-24" aria-label={hero.title}>
        <div className="page-container">
          <IdeaBuilder />
        </div>
      </section>
    </>
  )
}
