import { ChangeDetectionStrategy, Component } from '@angular/core'
import { Skeleton } from '../components/ui/skeleton'
import { WizardHero } from '../components/layout/wizard-hero'
import { ModularPlanBuilder } from '../components/modularPlan/modular-plan-builder'
import { usePageMeta } from '../hooks/usePageMeta'
import { modularPlan, pages } from '../content/es'

/** /servicios/pagina-modular: arme su plan activando solo los módulos que necesita. */
@Component({
  selector: 'bva-modular-plan-page',
  imports: [WizardHero, ModularPlanBuilder, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-wizard-hero [eyebrow]="hero.eyebrow" [title]="hero.title" [lead]="hero.lead" [badges]="hero.badges" />
    @defer (on viewport; hydrate on viewport) {
      <section class="bg-mist py-10 pb-24" [attr.aria-label]="hero.title">
        <div class="page-container"><bva-modular-plan-builder /></div>
      </section>
    } @placeholder {
      <bva-skeleton shape="form" tone="mist" />
    }
  `,
})
export class ModularPlanPage {
  protected readonly hero = modularPlan.hero
  constructor() {
    usePageMeta({ title: pages.modularPlan.title, description: pages.modularPlan.description })
  }
}
