import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { BTN_LINE, formatMoment } from '../admin/live-ui'
import { useAgentActivity } from '../../hooks/useAgentActivity'
import type { PanelTab } from '../../utils/tenantPanel'
import { agentSections } from '../../content/es'

/** Inicio: lo que hicieron hoy los agentes por su cuenta, con un enlace a la sección de cada uno. */
@Component({
  selector: 'bva-agent-activity-card',
  imports: [AdminCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (agentTabs().length) {
      <bva-admin-card [title]="text.activity.title" [lead]="text.activity.lead">
        @if (h.activity().length === 0) {
          <p class="m-0 text-sm text-dim">{{ text.activity.empty }}</p>
        }
        <ul class="m-0 grid list-none gap-2 p-0">
          @for (item of h.activity(); track item.code) {
            <li class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-edge p-3 text-sm">
              <span class="min-w-0 flex-1 basis-64">
                <span class="font-semibold">{{ text.names[item.code] ?? item.code }}</span>
                <span class="ml-1 text-xs text-dim">{{ moment(item.at) }} · {{ text.auto.statuses[item.status ?? 'ok'] }}</span>
                @if (item.note) {
                  <span class="block text-dim">{{ item.note }}</span>
                }
              </span>
              @if (agentTabs().includes(tabOf(item.code))) {
                <button type="button" [class]="line" (click)="tab.emit(tabOf(item.code))">{{ text.activity.open }}</button>
              }
            </li>
          }
        </ul>
      </bva-admin-card>
    }
  `,
})
export class AgentActivityCard {
  readonly tabs = input.required<PanelTab[]>()
  readonly tab = output<PanelTab>()
  protected readonly text = agentSections
  protected readonly line = BTN_LINE
  protected readonly moment = formatMoment
  protected readonly agentTabs = computed(() => this.tabs().filter((t) => t.startsWith('ia-')))
  protected readonly tabOf = (code: string) => `ia-${code}` as PanelTab
  protected readonly h = useAgentActivity(() => this.agentTabs().length > 0)
}
