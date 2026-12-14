import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { LucideDynamicIcon } from '@lucide/angular'
import { agentLiveDemo as text } from '../../content/es'
import type { DemoAgent, DemoAgentId } from '../../config/agentDemo'

/** Las diez tarjetas de agentes de la demostración. La elegida se resalta y se anuncia como seleccionada. */
@Component({
  selector: 'bva-demo-agent-picker',
  imports: [LucideDynamicIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <ul class="m-0 grid list-none grid-cols-5 gap-3 p-0 max-[1100px]:grid-cols-3 max-sm:grid-cols-2" [attr.aria-label]="text.pickTitle">
      @for (agent of agents(); track agent.id) {
        <li>
          <button
            type="button"
            (click)="picked.emit(agent.id)"
            [attr.aria-pressed]="agent.id === selected()"
            [class]="
              'group flex h-full w-full cursor-pointer flex-col gap-2.5 rounded-lg border bg-white p-4 text-left transition-[transform,box-shadow,border-color] duration-220 ease-brand hover:-translate-y-0.5 ' +
              (agent.id === selected()
                ? 'border-blue shadow-[0_0_0_3px_rgba(47,91,255,0.18),0_24px_50px_-30px_rgba(47,91,255,0.7)]'
                : 'border-line hover:border-blue-soft hover:shadow-[0_20px_50px_-30px_rgba(10,10,11,0.35)]')
            "
          >
            <span
              aria-hidden="true"
              [class]="
                'grid size-10 place-items-center rounded-md text-white transition-transform duration-220 group-hover:scale-105 ' +
                (agent.id === selected() ? 'bg-[linear-gradient(135deg,var(--color-blue),#7c3aed)]' : 'bg-ink')
              "
            >
              <svg [lucideIcon]="agent.icon" class="size-5"></svg>
            </span>
            <span class="font-display text-[0.95rem] leading-tight font-semibold">{{ text.agents[agent.id].name }}</span>
            <span class="text-[0.78rem] leading-snug text-muted">{{ text.agents[agent.id].tagline }}</span>
          </button>
        </li>
      }
    </ul>
  `,
})
export class DemoAgentPicker {
  readonly agents = input.required<readonly DemoAgent[]>()
  readonly selected = input.required<DemoAgentId>()
  readonly picked = output<DemoAgentId>()
  protected readonly text = text
}
