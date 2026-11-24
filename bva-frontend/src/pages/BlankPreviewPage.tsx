import WizardHero from '../components/layout/WizardHero'
import BlankPreviewBuilder from '../components/blankPreview/BlankPreviewBuilder'
import { usePageMeta } from '../hooks/usePageMeta'
import { blankPreview, pages } from '../content/es'

const { hero } = blankPreview

/** /servicios/pagina-blanca: vista previa interactiva y guiada de la página blanca. */
export default function BlankPreviewPage() {
  usePageMeta({ title: pages.blankPreview.title, description: pages.blankPreview.description })
  return (
    <>
      <WizardHero eyebrow={hero.eyebrow} title={hero.title} lead={hero.lead} badges={hero.badges} />
      <section className="bg-mist py-10 pb-24" aria-label={hero.title}>
        <div className="page-container">
          <BlankPreviewBuilder />
        </div>
      </section>
    </>
  )
}
