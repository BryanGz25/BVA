import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import { Skeleton } from '../components/ui/skeleton'
import { Button } from '../components/ui/button'
import { AgentDemo } from '../components/agents/agent-demo'
import { AgentDemoDialog } from '../components/agents/agent-demo-dialog'
import { RouterLink } from '@angular/router'
import { WizardHero } from '../components/layout/wizard-hero'
import { SectionHeading } from '../components/ui/section-heading'
import { AgentCard } from '../components/agents/agent-card'
import { AgentPacks } from '../components/agents/agent-packs'
import { SavingsCalculator } from '../components/agents/savings-calculator'
import { ReachUs } from '../components/contact/reach-us'
import { TourOffer } from '../components/tour/tour-offer'
import { GuidedTour } from '../components/tour/guided-tour'
import { FilterChips } from '../components/ui/filter-chips'
import { AGENT_SECTORS, EXTRA_RUNS_PRICE } from '../config/agents'
import { useAgentsCatalog } from '../hooks/useAgentsCatalog'
import { useGuidedTour } from '../hooks/useGuidedTour'
import { usePageMeta } from '../hooks/usePageMeta'
import { PATHS } from '../routing/paths'
import { formatColones } from '../utils/pricing'
import { agents as text, layout, pages, tour } from '../content/es'
import type { SectorFilter } from '../utils/agents'

const SECTORS: { id: SectorFilter; label: string }[] = [
  { id: 'todos', label: text.sectors.todos },
  ...AGENT_SECTORS.map((id) => ({ id, label: text.sectors[id] })),
]

/** /servicios/agentes: membresía de agentes de IA, catálogo por sector, paquetes y uso responsable. */
@Component({
  selector: 'bva-agents-page',
  imports: [RouterLink, Button, WizardHero, SectionHeading, AgentCard, AgentPacks, SavingsCalculator, ReachUs, TourOffer, GuidedTour, FilterChips, Skeleton, AgentDemo, AgentDemoDialog],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-wizard-hero [eyebrow]="text.hero.eyebrow" [title]="pages.agents.title" [lead]="text.hero.lead" [badges]="text.hero.badges" />
    <section class="bg-mist py-12 pb-20" [attr.aria-label]="pages.agents.title">
      <div class="page-container flex flex-col gap-10">
        <div class="max-w-140"><bva-tour-offer [api]="guided" /></div>
        @defer (when guided.index() !== null) { <bva-guided-tour [api]="guided" /> }

        <aside class="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-[radial-gradient(circle_at_90%_0%,rgba(47,91,255,0.45),transparent_55%),var(--color-ink)] p-6 text-white">
          <div class="flex max-w-148 flex-col gap-1.5">
            <h2 class="text-[1.3rem]">{{ text.demoBanner.title }}</h2>
            <p class="text-[0.95rem] text-muted-on-dark">{{ text.demoBanner.lead }}</p>
          </div>
          <bva-button [to]="paths.agentDemo" variant="glow">{{ text.demoBanner.button }} →</bva-button>
        </aside>

        <div data-tour="membresia" class="flex flex-col gap-4">
          <h2 class="text-[1.5rem]">{{ text.membership.title }}</h2>
          <ol class="m-0 grid list-none grid-cols-4 gap-grid p-0 max-[1100px]:grid-cols-2 max-[560px]:grid-cols-1">
            @for (item of text.membership.items; track item.title; let i = $index) {
              <li class="flex flex-col gap-2 rounded-lg border border-line bg-white p-5">
                <span aria-hidden="true" class="grid size-8 place-items-center rounded-full bg-blue text-[0.85rem] font-bold text-white">{{ i + 1 }}</span>
                <p class="font-semibold">{{ item.title }}</p>
                <p class="text-[0.875rem] leading-snug text-muted">{{ itemText(item.text) }}</p>
              </li>
            }
          </ol>
        </div>

        <div class="flex flex-col gap-4">
          <div data-tour="sectores" class="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-white p-4">
            <span class="text-[0.8rem] font-semibold text-muted">{{ text.filter }}</span>
            <bva-filter-chips [options]="sectors" [value]="catalog.sector()" (changed)="setSector($event)" [label]="text.filter" />
            <span aria-live="polite" class="text-[0.8rem] text-muted">{{ text.count(catalog.list().length) }}</span>
          </div>
          <h2 class="text-[1.5rem]">{{ text.catalogTitle }}</h2>
          <ul data-tour="catalogo" class="m-0 grid list-none grid-cols-3 gap-grid p-0 max-[1100px]:grid-cols-2 max-sm:grid-cols-1">
            @for (agent of catalog.list(); track agent.id) {
              <bva-agent-card [agent]="agent" (want)="catalog.want($event)" (preview)="previewAgent.set($event)" />
            }
          </ul>
        </div>

        @defer (when previewAgent() !== null) {
          <bva-agent-demo-dialog [agent]="previewAgent()" (closed)="previewAgent.set(null)" />
        }
        <div id="vista-previa" class="scroll-mt-24">
          @defer (on viewport; hydrate on viewport) {
            <div><bva-agent-demo [agent]="demoAgent()" (agentChange)="demoAgent.set($event)" /></div>
          } @placeholder {
            <div role="status" aria-busy="true" class="skeleton h-180 rounded-lg"><span class="sr-only">{{ loadingText }}</span></div>
          }
        </div>

        <div data-tour="paquetes" class="flex flex-col gap-4">
          <bva-section-heading id="paquetes-title" [title]="text.packsTitle" [lead]="text.packsLead" />
          <bva-agent-packs [packs]="catalog.packs()" (want)="catalog.want($event)" />
          <p class="text-[0.8rem] text-muted">{{ text.priceNote }}</p>
        </div>

        @defer (on viewport; hydrate on viewport) {
          <div><bva-savings-calculator /></div>
        } @placeholder {
          <div role="status" aria-busy="true" class="skeleton h-80 rounded-lg"><span class="sr-only">{{ loadingText }}</span></div>
        }

        <aside data-tour="responsable" class="flex flex-col gap-3 rounded-lg border border-[rgba(15,118,110,0.35)] bg-[rgba(15,118,110,0.06)] p-6">
          <h2 class="text-[1.3rem]">{{ text.responsible.title }}</h2>
          <ul class="m-0 flex list-none flex-col gap-2 p-0">
            @for (point of text.responsible.points; track point) {
              <li class="flex gap-2.5 text-[0.925rem]"><span aria-hidden="true" class="font-bold text-success">✓</span>{{ point }}</li>
            }
          </ul>
          <p class="flex flex-wrap gap-4 text-[0.875rem] font-semibold">
            <a [routerLink]="paths.privacy" class="text-blue-strong">{{ text.responsible.privacy }}</a>
            <a [routerLink]="paths.terms" fragment="ia" class="text-blue-strong">{{ text.responsible.terms }}</a>
          </p>
        </aside>
      </div>
    </section>
    @defer (on viewport; hydrate on viewport) {
      <div><bva-reach-us /></div>
    } @placeholder {
      <bva-skeleton shape="banner" tone="dark" />
    }
  `,
})
export class AgentsPage {
  protected readonly loadingText = layout.loadingSection
  protected readonly text = text
  protected readonly pages = pages
  protected readonly paths = PATHS
  protected readonly sectors = SECTORS
  protected readonly demoAgent = signal('atencion')
  /** Agente abierto con «Ver cómo funciona» (en una ventana); null si no hay ninguno. */
  protected readonly previewAgent = signal<string | null>(null)
  protected readonly catalog = useAgentsCatalog()
  protected readonly guided = useGuidedTour(tour.agents, 'bva:tour:agentes')
  constructor() {
    usePageMeta({ title: pages.agents.title, description: pages.agents.description })
  }
  protected setSector(id: string) {
    this.catalog.setSector(id as SectorFilter)
  }
  protected itemText(value: string | ((price: string) => string)) {
    return typeof value === 'function' ? value(formatColones(EXTRA_RUNS_PRICE)) : value
  }
}
