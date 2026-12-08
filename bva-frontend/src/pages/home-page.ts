import { ChangeDetectionStrategy, Component } from '@angular/core'
import { Hero } from '../components/hero/hero'
import { ServicesSection } from '../components/services/services-section'
import { PlanCompare } from '../components/pricing/plan-compare'
import { ProcessSection } from '../components/process/process-section'
import { TrustSection } from '../components/trust/trust-section'
import { SuccessStories } from '../components/stories/success-stories'
import { IndustriesSection } from '../components/industries/industries-section'
import { FaqSection } from '../components/faq/faq-section'
import { CtaBanner } from '../components/cta/cta-banner'
import { Skeleton } from '../components/ui/skeleton'
import { usePageMeta } from '../hooks/usePageMeta'
import { pages } from '../content/es'
import { HOME_ANCHORS } from '../routing/paths'

/**
 * Portada: qué hacemos, cuánto cuesta (comparación de los tres caminos), quiénes somos, cómo
 * trabajamos, para quién y preguntas. Solo se deja fuera lo que ya es idéntico en otra pestaña:
 * los caminos (/servicios), la plataforma (/plataforma) y el formulario (/contacto).
 */
@Component({
  selector: 'bva-home-page',
  imports: [Hero, ServicesSection, PlanCompare, TrustSection, SuccessStories, ProcessSection, IndustriesSection, FaqSection, CtaBanner, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-hero />
    <!-- Cada sección baja su código y se hidrata al entrar en pantalla; mientras tanto, su esqueleto. -->
    @defer (on viewport; hydrate on viewport) {
      <div><bva-services-section /></div>
    } @placeholder {
      <bva-skeleton [anchor]="anchors.services" />
    }
    @defer (on viewport; hydrate on viewport) {
      <div><bva-plan-compare /></div>
    } @placeholder {
      <bva-skeleton anchor="precios" />
    }
    @defer (on viewport; hydrate on viewport) {
      <div><bva-trust-section /></div>
    } @placeholder {
      <bva-skeleton tone="dark" />
    }
    @defer (on viewport; hydrate on viewport) {
      <div><bva-success-stories /></div>
    } @placeholder {
      <bva-skeleton tone="mist" />
    }
    @defer (on viewport; hydrate on viewport) {
      <div><bva-process-section /></div>
    } @placeholder {
      <bva-skeleton shape="split" tone="dark" [anchor]="anchors.process" />
    }
    @defer (on viewport; hydrate on viewport) {
      <div><bva-industries-section /></div>
    } @placeholder {
      <bva-skeleton [anchor]="anchors.industries" />
    }
    @defer (on viewport; hydrate on viewport) {
      <div><bva-faq-section /></div>
    } @placeholder {
      <bva-skeleton shape="list" anchor="preguntas" />
    }
    @defer (on viewport; hydrate on viewport) {
      <div><bva-cta-banner /></div>
    } @placeholder {
      <bva-skeleton shape="banner" tone="dark" />
    }
  `,
})
export class HomePage {
  protected readonly anchors = HOME_ANCHORS
  constructor() {
    usePageMeta({ description: pages.home.description })
  }
}
