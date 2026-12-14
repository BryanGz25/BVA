import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { RouterLink } from '@angular/router'
import { agentDemo } from '../../content/es'
import { PATHS } from '../../routing/paths'
import { isTryable } from '../../config/agentDemos'

/** Probarlo de verdad usa IA: con sesión se va al panel; si no, se invita a crear una cuenta. */
@Component({
  selector: 'bva-agent-demo-try',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <div class="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-ink p-6 text-white">
      <div class="flex max-w-[62ch] flex-col gap-1.5">
        <p class="font-display text-[1.15rem] font-bold">{{ ready() ? text.readyTitle : text.title }}</p>
        <p class="text-[0.875rem] leading-snug text-muted-on-dark">{{ hasAccount() ? (ready() ? text.readyPanelLead : text.panelLead) : text.lead }}</p>
      </div>
      <div class="flex flex-wrap gap-3">
        @if (hasAccount()) {
          <a [routerLink]="paths.panel" [queryParams]="{ tab: 'agentes', agente: agent() || null }" class="inline-flex min-h-11 items-center rounded-md bg-blue px-5 text-[0.9rem] font-semibold text-white hover:bg-blue-strong">{{ text.panel }}</a>
        } @else {
          <a [routerLink]="paths.register" class="inline-flex min-h-11 items-center rounded-md bg-blue px-5 text-[0.9rem] font-semibold text-white hover:bg-blue-strong">{{ text.register }}</a>
          <a [routerLink]="paths.login" class="inline-flex min-h-11 items-center rounded-md border border-white/25 px-5 text-[0.9rem] font-semibold text-white hover:border-white">{{ text.login }}</a>
        }
      </div>
    </div>
  `,
})
export class AgentDemoTry {
  readonly hasAccount = input(false)
  /** Código del agente que se está viendo: el panel lo abre directo. */
  readonly agent = input('')
  protected readonly ready = computed(() => isTryable(this.agent()))
  protected readonly text = agentDemo.try
  protected readonly paths = PATHS
}
