import { ChangeDetectionStrategy, Component } from '@angular/core'
import { Skeleton } from '../components/ui/skeleton'
import { WizardHero } from '../components/layout/wizard-hero'
import { BlankPreviewBuilder } from '../components/blankPreview/blank-preview-builder'
import { usePageMeta } from '../hooks/usePageMeta'
import { blankPreview, pages } from '../content/es'

/** /servicios/pagina-blanca: vista previa interactiva y guiada de la página blanca. */
@Component({
  selector: 'bva-blank-preview-page',
  imports: [WizardHero, BlankPreviewBuilder, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-wizard-hero [eyebrow]="hero.eyebrow" [title]="hero.title" [lead]="hero.lead" [badges]="hero.badges" />
    @defer (on viewport; hydrate on viewport) {
      <section class="bg-mist py-10 pb-24" [attr.aria-label]="hero.title">
        <div class="page-container"><bva-blank-preview-builder /></div>
      </section>
    } @placeholder {
      <bva-skeleton shape="form" tone="mist" />
    }
  `,
})
export class BlankPreviewPage {
  protected readonly hero = blankPreview.hero
  constructor() {
    usePageMeta({ title: pages.blankPreview.title, description: pages.blankPreview.description })
  }
}
