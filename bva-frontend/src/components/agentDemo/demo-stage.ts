import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { Button } from '../ui/button'
import { DemoResult } from './demo-result'
import { DemoSteps } from './demo-steps'
import { agentLiveDemo as text } from '../../content/es'
import type { AgentLiveDemoApi } from '../../hooks/useAgentLiveDemo'
import type { DemoMode } from '../../hooks/useAgentLiveDemo'
import type { DemoScenarioId } from '../../config/agentDemo'

/** La mesa de trabajo: la empresa de ejemplo, lo que le llega al agente, lo que hace paso a paso y su resultado. */
@Component({
  selector: 'bva-demo-stage',
  imports: [Button, DemoResult, DemoSteps],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="flex flex-col gap-6 rounded-lg border border-line bg-white p-5 shadow-[0_30px_80px_-50px_rgba(10,10,11,0.4)] sm:p-7">
      <header class="flex flex-wrap items-end justify-between gap-4">
        <div class="flex flex-col gap-1">
          <p class="m-0 text-[0.75rem] font-semibold tracking-wide text-muted uppercase">{{ text.stage.company }}</p>
          <h2 class="text-[1.4rem] leading-tight">{{ api().agent().company }}</h2>
        </div>
        @if (api().agent().scenarios.length > 1) {
          <div role="group" [attr.aria-label]="text.stage.scenarioLabel" class="flex flex-wrap gap-2">
            @for (id of api().agent().scenarios; track id) {
              <button
                type="button"
                (click)="api().pickScenario(id)"
                [attr.aria-pressed]="id === api().scenario().id"
                [class]="'min-h-10 cursor-pointer rounded-full border px-4 text-[0.82rem] font-semibold transition-colors duration-160 ' + (id === api().scenario().id ? 'border-blue bg-blue text-white' : 'border-line bg-white hover:border-blue')"
              >{{ title(id) }}</button>
            }
          </div>
        }
      </header>

      <div class="grid gap-6 md:grid-cols-2">
        <section class="flex flex-col gap-3" aria-labelledby="demo-request">
          <h3 id="demo-request" class="m-0 text-[0.8rem] font-semibold tracking-wide text-muted uppercase">{{ text.stage.request }}</h3>
          <div class="flex flex-col gap-2 rounded-md border border-line border-l-4 border-l-blue bg-mist p-4">
            <p class="m-0 text-[0.78rem] font-bold text-blue-strong">{{ api().scenario().channel }}</p>
            <p class="m-0 text-[0.95rem] leading-relaxed">{{ api().scenario().request }}</p>
          </div>
        </section>
        <section class="flex flex-col gap-3" aria-labelledby="demo-works">
          <h3 id="demo-works" class="m-0 text-[0.8rem] font-semibold tracking-wide text-muted uppercase">{{ text.stage.agentWorks }}</h3>
          @if (api().phase() === 'idle') {
            <p class="m-0 text-[0.9rem] text-muted">{{ text.agents[api().agentId()].tagline }}.</p>
          } @else {
            <bva-demo-steps [steps]="api().steps()" />
            @if (api().phase() === 'working' && api().mode() === 'vivo' && api().steps().length <= 2) {
              <p class="m-0 text-[0.8rem] text-muted">{{ text.stage.waitingLive }}</p>
            }
          }
        </section>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
        <div class="flex flex-col gap-1.5">
          <div role="radiogroup" [attr.aria-label]="text.stage.mode" class="inline-flex rounded-full border border-line bg-mist p-1">
            @for (m of modes; track m.id) {
              <button
                type="button"
                role="radio"
                [attr.aria-checked]="api().mode() === m.id"
                [disabled]="m.id === 'vivo' && api().liveAvailable() === false"
                (click)="api().setMode(m.id)"
                [class]="'min-h-9 cursor-pointer rounded-full px-4 text-[0.82rem] font-semibold transition-colors duration-160 disabled:cursor-not-allowed disabled:opacity-50 ' + (api().mode() === m.id ? 'bg-ink text-white' : 'text-muted hover:text-ink')"
              >{{ m.label }}</button>
            }
          </div>
          <p class="m-0 max-w-96 text-[0.78rem] text-muted">
            {{ api().liveAvailable() === false ? text.stage.liveUnavailable : api().mode() === 'vivo' ? text.stage.modeLiveHint : text.stage.modeSampleHint }}
          </p>
        </div>
        <bva-button (click)="api().start()" [disabled]="api().phase() === 'working'" className="min-w-52">
          {{ api().phase() === 'working' ? text.stage.running : api().notice() && api().liveAvailable() !== false ? text.stage.retryLive : api().phase() === 'done' ? text.stage.again : text.stage.run }}
        </bva-button>
      </div>

      @if (api().notice(); as key) {
        <p role="status" class="m-0 rounded-md border border-[rgba(180,83,9,0.35)] bg-[rgba(180,83,9,0.07)] px-3 py-2 text-[0.85rem] text-warning">{{ text.notices[key] }}</p>
      }
      @if (api().result(); as run) {
        <bva-demo-result [run]="run" [blocks]="api().blocks()" />
      }
    </div>
  `,
})
export class DemoStage {
  readonly api = input.required<AgentLiveDemoApi>()
  protected readonly text = text
  protected readonly modes: { id: DemoMode; label: string }[] = [
    { id: 'vivo', label: text.stage.modeLive },
    { id: 'ejemplo', label: text.stage.modeSample },
  ]
  protected title = (id: DemoScenarioId) => text.scenarios[id].title
}
