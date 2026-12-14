import { ChangeDetectionStrategy, Component } from '@angular/core'
import { RouterLink } from '@angular/router'
import { WizardHero } from '../components/layout/wizard-hero'
import { SectionHeading } from '../components/ui/section-heading'
import { Skeleton } from '../components/ui/skeleton'
import { ReachUs } from '../components/contact/reach-us'
import { DemoAgentPicker } from '../components/agentDemo/demo-agent-picker'
import { DemoStage } from '../components/agentDemo/demo-stage'
import { useAgentLiveDemo } from '../hooks/useAgentLiveDemo'
import { usePageMeta } from '../hooks/usePageMeta'
import { PATHS } from '../routing/paths'
import { agentLiveDemo as text, pages } from '../content/es'

/** /servicios/agentes/demo: los agentes de IA trabajando en vivo con datos de una empresa de ejemplo. */
@Component({
  selector: 'bva-agent-demo-page',
  imports: [RouterLink, WizardHero, SectionHeading, Skeleton, ReachUs, DemoAgentPicker, DemoStage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-wizard-hero [eyebrow]="text.hero.eyebrow" [title]="pages.agentLiveDemo.title" [lead]="text.hero.lead" [badges]="text.hero.badges" />
    <section class="bg-mist py-12 pb-20" [attr.aria-label]="pages.agentLiveDemo.title">
      <div class="page-container flex flex-col gap-8">
        <div class="flex flex-col gap-4">
          <bva-section-heading id="demo-pick" [title]="text.pickTitle" [lead]="text.pickLead" />
          <bva-demo-agent-picker [agents]="demo.agents" [selected]="demo.agentId()" (picked)="demo.pickAgent($event)" />
        </div>
        <bva-demo-stage [api]="demo" />
        <p class="text-[0.9rem]">
          <a [routerLink]="paths.agents" class="font-semibold text-blue-strong">{{ text.cta.back }} →</a>
        </p>
      </div>
    </section>
    @defer (on viewport; hydrate on viewport) {
      <div><bva-reach-us /></div>
    } @placeholder {
      <bva-skeleton shape="banner" tone="dark" />
    }
  `,
})
export class AgentDemoPage {
  protected readonly text = text
  protected readonly pages = pages
  protected readonly paths = PATHS
  protected readonly demo = useAgentLiveDemo()
  constructor() {
    usePageMeta({ title: pages.agentLiveDemo.title, description: pages.agentLiveDemo.description })
  }
}
