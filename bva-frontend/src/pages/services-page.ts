import { ChangeDetectionStrategy, Component } from '@angular/core'
import { PageHero } from '../components/layout/page-hero'
import { Button } from '../components/ui/button'
import { ServicesStory, CHOICES_ID, STORY_ID } from '../components/story/services-story'
import { PathChooser } from '../components/story/path-chooser'
import { PageChooser } from '../components/chooser/page-chooser'
import { PricingSection } from '../components/pricing/pricing-section'
import { CtaBanner } from '../components/cta/cta-banner'
import { Skeleton } from '../components/ui/skeleton'
import { PATHS } from '../routing/paths'
import { VIDEOS } from '../config/videos'
import { usePageMeta } from '../hooks/usePageMeta'
import { pages, pricing, story } from '../content/es'

/**
 * /servicios: recorrido «Cómo funciona» con efecto scroll, los tres caminos (blanca, modular o a
 * la medida), la ayuda para elegir, planes y precios, y un llamado a la acción.
 */
@Component({
  selector: 'bva-services-page',
  imports: [PageHero, Button, ServicesStory, PathChooser, PageChooser, PricingSection, CtaBanner, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-page-hero [eyebrow]="story.eyebrow" [title]="pages.services.heroTitle" [lead]="pages.services.heroLead" [video]="video">
      <bva-button [to]="paths.services + '#' + storyId">{{ story.title }}</bva-button>
      <bva-button [to]="paths.services + '#' + choicesId" variant="secondary" [onDark]="true">{{ story.toChoices }}</bva-button>
      <bva-button [to]="paths.services + '#planes'" variant="ghost" className="text-white">{{ pricing.section.heroCta }}</bva-button>
    </bva-page-hero>
    @defer (on viewport; hydrate on viewport) {
      <div><bva-services-story /></div>
    } @placeholder {
      <bva-skeleton shape="split" [anchor]="storyId" minHeight="100vh" />
    }
    @defer (on viewport; hydrate on viewport) {
      <div><bva-path-chooser [id]="choicesId" /></div>
    } @placeholder {
      <bva-skeleton tone="mist" [anchor]="choicesId" />
    }
    @defer (on viewport; hydrate on viewport) {
      <div><bva-page-chooser /></div>
    } @placeholder {
      <bva-skeleton tone="dark" anchor="elegir" />
    }
    @defer (on viewport; hydrate on viewport) {
      <div><bva-pricing-section /></div>
    } @placeholder {
      <bva-skeleton tone="mist" anchor="planes" />
    }
    @defer (on viewport; hydrate on viewport) {
      <div><bva-cta-banner /></div>
    } @placeholder {
      <bva-skeleton shape="banner" tone="dark" />
    }
  `,
})
export class ServicesPage {
  protected readonly story = story
  protected readonly pages = pages
  protected readonly pricing = pricing
  protected readonly paths = PATHS
  protected readonly video = VIDEOS.services
  protected readonly storyId = STORY_ID
  protected readonly choicesId = CHOICES_ID
  constructor() {
    usePageMeta({ title: pages.services.title, description: pages.services.description })
  }
}
