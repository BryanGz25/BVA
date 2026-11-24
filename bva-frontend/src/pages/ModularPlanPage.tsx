import WizardHero from '../components/layout/WizardHero'
import ModularPlanBuilder from '../components/modularPlan/ModularPlanBuilder'
import { usePageMeta } from '../hooks/usePageMeta'
import { modularPlan, pages } from '../content/es'

const { hero } = modularPlan

/** /servicios/pagina-modular: arme su plan activando solo los módulos que necesita. */
export default function ModularPlanPage() {
  usePageMeta({ title: pages.modularPlan.title, description: pages.modularPlan.description })
  return (
    <>
      <WizardHero eyebrow={hero.eyebrow} title={hero.title} lead={hero.lead} badges={hero.badges} />
      <section className="bg-mist py-10 pb-24" aria-label={hero.title}>
        <div className="page-container">
          <ModularPlanBuilder />
        </div>
      </section>
    </>
  )
}
