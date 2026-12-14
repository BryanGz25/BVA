import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { FilterChips, type FilterOption } from '../ui/filter-chips'
import { AgentDemoSite } from './agent-demo-site'
import { AgentDemoRun } from './agent-demo-run'
import { AgentDemoTry } from './agent-demo-try'
import { AGENT_OFFERS } from '../../config/agents'
import { DEMO_BUSINESSES, type DemoBusinessId } from '../../config/agentDemos'
import { agentDemo, agents } from '../../content/es'
import { useAgentDemo } from '../../hooks/useAgentDemo'
import { demoSite, hasDemo } from '../../utils/agentDemo'

const AGENTS: FilterOption[] = AGENT_OFFERS.filter((a) => hasDemo(a.id)).map((a) => ({
  id: a.id,
  label: agents.items[a.id as keyof typeof agents.items].name,
}))
const BUSINESSES: FilterOption[] = DEMO_BUSINESSES.map((id) => ({ id, label: demoSite(id).label }))

/**
 * Vista previa de los agentes: se elige un ejemplo de la galería (y, en la sección de la página,
 * también el agente) y se ve, simulado, qué le llega, qué revisa y qué entrega. No usa IA; probarlo
 * de verdad pide una cuenta. En la ventana de un agente (`pickAgent` en false) el agente ya está elegido.
 */
@Component({
  selector: 'bva-agent-demo',
  imports: [FilterChips, AgentDemoSite, AgentDemoRun, AgentDemoTry],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  template: `
    @if (pickAgent()) {
      <div class="flex max-w-[70ch] flex-col gap-2">
        <p class="text-[0.75rem] font-bold tracking-[0.14em] text-blue-strong uppercase">{{ text.eyebrow }}</p>
        <h2 class="text-[1.6rem] leading-tight">{{ text.title }}</h2>
        <p class="text-muted">{{ text.lead }}</p>
      </div>
    }
    <div class="flex flex-col gap-3 rounded-lg border border-line bg-white p-4">
      @if (pickAgent()) {
        <div class="flex flex-col gap-2 border-b border-line pb-3">
          <span class="text-[0.8rem] font-semibold text-muted">{{ text.agentLabel }}</span>
          <bva-filter-chips [options]="agentOptions" [value]="agent()" (changed)="agentChange.emit($event)" [label]="text.agentLabel" />
        </div>
      }
      <div class="flex flex-col gap-2">
        <span class="text-[0.8rem] font-semibold text-muted">{{ text.businessLabel }}</span>
        <bva-filter-chips [options]="businessOptions" [value]="demo.business()" (changed)="setBusiness($event)" [label]="text.businessLabel" />
      </div>
    </div>
    <div class="grid grid-cols-[minmax(0,6fr)_minmax(0,5fr)] items-start gap-grid max-[900px]:grid-cols-1">
      <bva-agent-demo-site [site]="demo.site()" [page]="demo.page()" [height]="siteHeight()" />
      <bva-agent-demo-run [api]="demo" />
    </div>
    <bva-agent-demo-try [hasAccount]="demo.hasAccount()" [agent]="agent()" />
  `,
})
export class AgentDemo {
  readonly agent = input.required<string>()
  readonly pickAgent = input(true)
  readonly siteHeight = input('h-130')
  readonly agentChange = output<string>()
  protected readonly text = agentDemo
  protected readonly agentOptions = AGENTS
  protected readonly businessOptions = BUSINESSES
  protected readonly demo = useAgentDemo(() => this.agent())
  protected setBusiness(id: string) {
    this.demo.business.set(id as DemoBusinessId)
  }
}
