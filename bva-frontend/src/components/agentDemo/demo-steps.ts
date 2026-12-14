import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import type { DemoStep } from '../../hooks/useAgentLiveDemo'

/** Lo que el agente va haciendo, paso a paso: el activo gira, los terminados llevan una marca. */
@Component({
  selector: 'bva-demo-steps',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <ol class="m-0 flex list-none flex-col gap-3 p-0" aria-live="polite">
      @for (step of steps(); track $index) {
        <li class="flex animate-fade-in items-start gap-3">
          <span
            aria-hidden="true"
            [class]="
              'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border text-[0.65rem] font-bold transition-colors duration-220 ' +
              (step.state === 'done' ? 'border-success bg-success text-white' : step.state === 'active' ? 'border-blue bg-white' : 'border-line bg-white')
            "
          >
            @if (step.state === 'done') {
              ✓
            } @else if (step.state === 'active') {
              <span class="size-2.5 animate-spin-slow rounded-full border-2 border-blue border-t-transparent"></span>
            }
          </span>
          <span [class]="'text-[0.9rem] leading-snug ' + (step.state === 'pending' ? 'text-muted' : 'font-semibold')">
            {{ step.label }}
            <span class="sr-only">{{ step.state === 'done' ? '(listo)' : step.state === 'active' ? '(en curso)' : '' }}</span>
          </span>
        </li>
      }
    </ol>
  `,
})
export class DemoSteps {
  readonly steps = input.required<readonly DemoStep[]>()
}
