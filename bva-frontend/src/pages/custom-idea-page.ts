import { ChangeDetectionStrategy, Component } from '@angular/core'
import { Skeleton } from '../components/ui/skeleton'
import { WizardHero } from '../components/layout/wizard-hero'
import { IdeaBuilder } from '../components/customIdea/idea-builder'
import { usePageMeta } from '../hooks/usePageMeta'
import { customIdea, pages } from '../content/es'

/** /servicios/a-la-medida: la persona cuenta su idea y recibe una propuesta a la medida. */
@Component({
  selector: 'bva-custom-idea-page',
  imports: [WizardHero, IdeaBuilder, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-wizard-hero [eyebrow]="hero.eyebrow" [title]="hero.title" [lead]="hero.lead" [badges]="hero.badges" />
    @defer (on viewport; hydrate on viewport) {
      <section class="bg-mist py-10 pb-24" [attr.aria-label]="hero.title">
        <div class="page-container"><bva-idea-builder /></div>
      </section>
    } @placeholder {
      <bva-skeleton shape="form" tone="mist" />
    }
  `,
})
export class CustomIdeaPage {
  protected readonly hero = customIdea.hero
  constructor() {
    usePageMeta({ title: pages.customIdea.title, description: pages.customIdea.description })
  }
}
