import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { AdminCard } from './admin-card'
import { PanelState } from '../panel/panel-state'
import { BTN_MAIN, Feedback, SelectField, formatDay } from './live-ui'
import type { AgentSalesState } from '../../hooks/useAdminAgentSales'
import { useAgentAssignment } from '../../hooks/useAgentAssignment'
import { adminAgentSales } from '../../content/es'

/** Asignar agentes: se elige la empresa y se marcan los agentes que va a tener. */
@Component({
  selector: 'bva-agent-assignment',
  imports: [AdminCard, PanelState, Feedback, SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <div class="grid gap-4">
        <div class="max-w-sm">
          <bva-select-field [label]="text.company" [value]="s.company()" (changed)="s.choose($event)">
            <option value="">{{ text.choose }}</option>
            @for (t of a().data()!.tenants; track t.id) { <option [value]="t.id">{{ t.name }}</option> }
          </bva-select-field>
        </div>
        @if (s.company()) {
          @if (s.list().length === 0) {
            <bva-panel-state [loading]="s.loading()" [error]="s.error()" [empty]="false" emptyText="" (retry)="s.reload()" />
          } @else {
            <fieldset class="m-0 grid gap-2 border-0 p-0" [disabled]="s.busy()">
              <legend class="sr-only">{{ text.title }}</legend>
              @for (agent of s.list(); track agent.code) {
                <label class="flex cursor-pointer items-center gap-3 rounded-md border border-edge p-3 text-sm has-checked:border-blue has-checked:bg-mist">
                  <input type="checkbox" class="size-4 accent-blue" [checked]="s.isOn(agent.code, agent.licensed)" (change)="s.toggle(agent.code, $any($event.target).checked)" />
                  <span class="flex min-w-0 flex-col">
                    <span class="font-semibold">{{ agent.name }}</span>
                    <span class="text-xs text-dim">{{ agent.licensed && agent.activeFrom ? text.since(day(agent.activeFrom)) : text.off }}</span>
                  </span>
                </label>
              }
            </fieldset>
            <p class="m-0 text-xs text-dim">{{ text.note }}</p>
            <bva-feedback [state]="s.state()" />
            <div>
              <button type="button" [class]="main" [disabled]="s.busy() || s.pending() === 0" (click)="s.save()">{{ text.save(s.pending()) }}</button>
            </div>
          }
        }
      </div>
    </bva-admin-card>
  `,
})
export class AgentAssignment {
  readonly a = input.required<AgentSalesState>()
  protected readonly text = adminAgentSales.assign
  protected readonly main = BTN_MAIN
  protected readonly day = formatDay
  protected readonly s = useAgentAssignment(() => this.a().reload())
}
