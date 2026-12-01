import WizardHero from '../components/layout/WizardHero'
import Button from '../components/ui/Button'
import GalleryCard from '../components/gallery/GalleryCard'
import GalleryViewer from '../components/gallery/GalleryViewer'
import ReachUs from '../components/contact/ReachUs'
import { FilterChips } from '../components/admin/AdminCard'
import { useGallery } from '../hooks/useGallery'
import { usePageMeta } from '../hooks/usePageMeta'
import { PATHS } from '../routing/paths'
import { ALL, type KindFilter } from '../utils/gallery'
import { gallery, pages, tour } from '../content/es'
import TourOffer from '../components/tour/TourOffer'
import GuidedTour from '../components/tour/GuidedTour'
import { useGuidedTour } from '../hooks/useGuidedTour'

const KINDS: { id: KindFilter; label: string }[] = [
  { id: ALL, label: gallery.kinds.todos },
  { id: 'blanca', label: gallery.kinds.blanca },
  { id: 'modular', label: gallery.kinds.modular },
]

/** /servicios/ejemplos: galería de páginas en vivo, filtrable, con visor en grande y contacto. */
export default function GalleryPage() {
  usePageMeta({ title: pages.gallery.title, description: pages.gallery.description })
  const api = useGallery()
  const guided = useGuidedTour(tour.gallery, 'bva:tour:galeria')
  const { filters, setKind, setTemplate, templates, examples, view } = api
  const rubros = [{ id: ALL, label: gallery.allTemplates }, ...templates]
  return (
    <>
      <WizardHero eyebrow={gallery.eyebrow} title={pages.gallery.title} lead={gallery.lead} badges={gallery.heroBadges} />
      <section className="bg-mist py-12 pb-24" aria-label={pages.gallery.title}>
        <div className="page-container flex flex-col gap-8">
          <div className="max-w-[560px]">
            <TourOffer api={guided} />
          </div>
          <GuidedTour api={guided} />
          <div data-tour="filtros" className="flex flex-col gap-4 rounded-lg border border-line bg-white p-5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[0.8rem] font-semibold text-muted">{gallery.kindFilter}</span>
              <FilterChips options={KINDS} value={filters.kind} onChange={setKind} label={gallery.kindFilter} />
              {filters.kind !== ALL && <span className="text-[0.8rem] text-muted">{gallery.kindHint[filters.kind]}</span>}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[0.8rem] font-semibold text-muted">{gallery.templateFilter}</span>
              <FilterChips options={rubros} value={filters.template} onChange={setTemplate} label={gallery.templateFilter} />
            </div>
            <p aria-live="polite" className="text-[0.8rem] text-muted">{gallery.count(examples.length)}</p>
          </div>

          {examples.length ? (
            <ul className="m-0 grid list-none grid-cols-3 gap-grid p-0 max-[1100px]:grid-cols-2 max-[680px]:grid-cols-1">
              {examples.map((example, i) => (
                <GalleryCard key={example.id} example={example} onView={view} first={i === 0} />
              ))}
            </ul>
          ) : (
            <p className="rounded-lg border border-dashed border-line bg-white p-8 text-center text-muted">{gallery.empty}</p>
          )}

          <div data-tour="idea" className="flex flex-wrap items-center justify-between gap-4 rounded-lg border-2 border-dashed border-blue/40 bg-white p-6">
            <div className="flex max-w-[640px] flex-col gap-1">
              <p className="font-display text-[1.2rem] font-bold">{gallery.custom.title}</p>
              <p className="text-muted">{gallery.custom.text}</p>
            </div>
            <Button to={PATHS.customIdea}>{gallery.custom.cta} →</Button>
          </div>
        </div>
      </section>
      <ReachUs />
      <GalleryViewer api={api} />
    </>
  )
}
