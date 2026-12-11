import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { BrandLoader } from '../ui/brand-loader'
import { agentDemo } from '../../content/es'
import type { AgentDemoApi } from '../../hooks/useAgentDemo'

/** Lo que hace el agente, paso a paso: qué le llega, qué herramientas usa y qué entrega. */
@Component({
  selector: 'bva-agent-demo-run',
  imports: [BrandLoader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex min-w-0 flex-col gap-3' },
  template: `
    <div class="flex items-center justify-between gap-3">
      <p class="text-[0.75rem] font-bold tracking-[0.12em] text-muted uppercase">{{ text.runPanel }}</p>
      <button type="button" (click)="api().replay()" class="min-h-9 cursor-pointer rounded-full border border-line bg-white px-3 text-[0.8rem] font-semibold hover:border-ink">↻ {{ text.replay }}</button>
    </div>
    @if (api().script(); as s) {
      <ol class="m-0 flex list-none flex-col gap-3 rounded-lg border border-line bg-white p-5 shadow-[0_24px_60px_-40px_rgba(10,10,11,0.45)]" aria-live="polite">
        <li class="flex flex-col gap-2">
          <span class="text-[0.75rem] font-semibold text-muted">{{ text.inputTitle }} · {{ text.triggers[s.trigger] }}</span>
          @if (api().showInput()) {
            <p class="max-w-[46ch] animate-[rise_360ms_var(--ease-brand)_both] self-start rounded-2xl rounded-tl-sm bg-mist px-4 py-2.5 text-[0.9rem] leading-snug">{{ s.input }}</p>
          } @else {
            <div class="skeleton h-10 w-2/3 rounded-2xl" aria-hidden="true"></div>
          }
        </li>
        <li class="flex flex-col gap-2 border-t border-line pt-3">
          <span class="text-[0.75rem] font-semibold text-muted">{{ text.stepsTitle }}</span>
          <ul class="m-0 flex list-none flex-col gap-2 p-0">
            @for (step of s.steps; track step.tool; let i = $index) {
              @let state = api().stepState(i);
              <li class="flex items-start gap-3 rounded-md border px-3 py-2.5 transition-colors duration-300" [class]="state === 'pending' ? 'border-line opacity-45' : state === 'working' ? 'border-blue/40 bg-blue/5' : 'border-line'">
                <span class="mt-0.5 grid size-5 shrink-0 place-items-center">
                  @switch (state) {
                    @case ('working') { <bva-brand-loader size="sm" /> }
                    @case ('done') { <span aria-hidden="true" class="grid size-5 place-items-center rounded-full bg-success text-[0.7rem] font-bold text-white">✓</span> }
                    @default { <span aria-hidden="true" class="size-2 rounded-full bg-line"></span> }
                  }
                </span>
                <span class="flex min-w-0 flex-col gap-0.5">
                  <span class="text-[0.875rem] font-semibold">{{ step.label }}</span>
                  <code class="text-[0.7rem] text-muted">{{ step.tool }}</code>
                  @if (state === 'done') {
                    <span class="animate-[fade-in_300ms_ease-out_both] text-[0.82rem] text-ink">{{ step.result }}</span>
                  } @else if (state === 'working') {
                    <span class="text-[0.82rem] text-muted">{{ text.working }}</span>
                  }
                </span>
              </li>
            }
          </ul>
        </li>
        <li class="flex flex-col gap-2 border-t border-line pt-3">
          <span class="text-[0.75rem] font-semibold text-muted">{{ text.outputTitle }}</span>
          @if (api().showOutput()) {
            <div class="flex animate-[rise_420ms_var(--ease-brand)_both] flex-col gap-2 rounded-md border border-blue/25 bg-[linear-gradient(180deg,rgba(47,91,255,0.06),transparent)] p-4">
              @for (line of s.output; track $index) {
                <p class="text-[0.9rem] leading-snug">{{ line }}</p>
              }
              <p class="mt-1 flex flex-wrap items-center gap-2 text-[0.78rem]">
                <span class="rounded-full px-2.5 py-0.5 font-bold" [class]="s.status === 'ok' ? 'bg-success/12 text-success' : 'bg-warning/12 text-warning'">{{ text.status[s.status] }}</span>
                <span class="text-muted">{{ text.statusHint[s.status] }}</span>
              </p>
            </div>
          } @else {
            <div class="skeleton h-24 rounded-md" aria-hidden="true"></div>
          }
        </li>
      </ol>
    }
    <p class="text-[0.75rem] text-muted">{{ text.simulated }}</p>
  `,
})
export class AgentDemoRun {
  readonly api = input.required<AgentDemoApi>()
  protected readonly text = agentDemo
}
