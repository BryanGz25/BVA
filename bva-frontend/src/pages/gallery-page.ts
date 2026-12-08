import { ChangeDetectionStrategy, Component, computed, viewChild } from '@angular/core'
import { Skeleton } from '../components/ui/skeleton'
import { WizardHero } from '../components/layout/wizard-hero'
import { Button } from '../components/ui/button'
import { GalleryCard } from '../components/gallery/gallery-card'
import { GalleryViewer } from '../components/gallery/gallery-viewer'
import { ReachUs } from '../components/contact/reach-us'
import { FilterChips } from '../components/ui/filter-chips'
import { TourOffer } from '../components/tour/tour-offer'
import { GuidedTour } from '../components/tour/guided-tour'
import { useGallery } from '../hooks/useGallery'
import { useGuidedTour } from '../hooks/useGuidedTour'
import { usePageMeta } from '../hooks/usePageMeta'
import { PATHS } from '../routing/paths'
import { ALL, type KindFilter } from '../utils/gallery'
import { gallery, pages, tour } from '../content/es'

/** /servicios/ejemplos: galería de páginas en vivo, filtrable, con visor en grande y contacto. */
@Component({
  selector: 'bva-gallery-page',
  imports: [WizardHero, Button, GalleryCard, GalleryViewer, ReachUs, FilterChips, TourOffer, GuidedTour, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-wizard-hero [eyebrow]="text.eyebrow" [title]="pages.gallery.title" [lead]="text.lead" [badges]="text.heroBadges" />
    <section class="bg-mist py-12 pb-24" [attr.aria-label]="pages.gallery.title">
      <div class="page-container flex flex-col gap-8">
        <div class="max-w-140"><bva-tour-offer [api]="guided" /></div>
        @defer (when guided.index() !== null) { <bva-guided-tour [api]="guided" /> }
        <div data-tour="filtros" class="flex flex-col gap-4 rounded-lg border border-line bg-white p-5">
          <div class="flex flex-wrap items-center gap-3">
            <span class="text-[0.8rem] font-semibold text-muted">{{ text.kindFilter }}</span>
            <bva-filter-chips [options]="kinds" [value]="api.filters().kind" (changed)="api.setKind($any($event))" [label]="text.kindFilter" />
            @if (api.filters().kind !== all) {
              <span class="text-[0.8rem] text-muted">{{ kindHint() }}</span>
            }
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <span class="text-[0.8rem] font-semibold text-muted">{{ text.templateFilter }}</span>
            <bva-filter-chips [options]="rubros" [value]="api.filters().template" (changed)="api.setTemplate($event)" [label]="text.templateFilter" />
          </div>
          <p aria-live="polite" class="text-[0.8rem] text-muted">{{ text.count(api.examples().length) }}</p>
        </div>

        @if (api.examples().length) {
          <ul class="m-0 grid list-none grid-cols-3 gap-grid p-0 max-[1100px]:grid-cols-2 max-[680px]:grid-cols-1">
            @for (example of api.examples(); track example.id; let i = $index) {
              <bva-gallery-card [example]="example" [first]="i === 0" (view)="api.view($event)" />
            }
          </ul>
        } @else {
          <p class="rounded-lg border border-dashed border-line bg-white p-8 text-center text-muted">{{ text.empty }}</p>
        }

        <div data-tour="idea" class="flex flex-wrap items-center justify-between gap-4 rounded-lg border-2 border-dashed border-blue/40 bg-white p-6">
          <div class="flex max-w-160 flex-col gap-1">
            <p class="font-display text-[1.2rem] font-bold">{{ text.custom.title }}</p>
            <p class="text-muted">{{ text.custom.text }}</p>
          </div>
          <bva-button [to]="paths.customIdea">{{ text.custom.cta }} →</bva-button>
        </div>
      </div>
    </section>
    @defer (on viewport; hydrate on viewport) {
      <div><bva-reach-us /></div>
    } @placeholder {
      <bva-skeleton shape="banner" tone="dark" />
    }
    <bva-gallery-viewer [open]="api.open()" [device]="api.device()" (deviceChange)="api.setDevice($event)" (closed)="api.close()" />
  `,
})
export class GalleryPage {
  protected readonly text = gallery
  protected readonly pages = pages
  protected readonly paths = PATHS
  protected readonly all = ALL
  protected readonly kinds: { id: KindFilter; label: string }[] = [
    { id: ALL, label: gallery.kinds.todos },
    { id: 'blanca', label: gallery.kinds.blanca },
    { id: 'modular', label: gallery.kinds.modular },
  ]
  private readonly viewer = viewChild.required(GalleryViewer)
  protected readonly api = useGallery(() => this.viewer().dialog()?.nativeElement)
  protected readonly guided = useGuidedTour(tour.gallery, 'bva:tour:galeria')
  protected readonly rubros = [{ id: ALL, label: gallery.allTemplates }, ...this.api.templates]
  protected readonly kindHint = computed(() => {
    const kind = this.api.filters().kind
    return kind === ALL ? '' : gallery.kindHint[kind]
  })
  constructor() {
    usePageMeta({ title: pages.gallery.title, description: pages.gallery.description })
  }
}
