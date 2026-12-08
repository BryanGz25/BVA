import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { Button } from '../ui/button'
import { AdminCard } from '../admin/admin-card'
import { MODULE_LABELS, type ModuleKey } from '../../config/adminDemo'
import { PATHS } from '../../routing/paths'
import { useNavigate } from '../../hooks/useRouter'
import { panel } from '../../content/es'
import type { ContactPrefill } from '../../hooks/useBlankPreview'

/** Módulos activos y disponibles de la empresa, y la membresía de agentes de IA. */
@Component({
  selector: 'bva-panel-modules',
  imports: [Button, AdminCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-6' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <ul class="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
        @for (key of all; track key) {
          <li [class]="'flex flex-col gap-3 rounded-md border p-4 ' + (isOn(key) ? 'border-blue bg-[rgba(47,91,255,0.04)]' : 'border-edge')">
            <div class="flex items-center justify-between gap-2">
              <span class="font-semibold">{{ labels[key] }}</span>
              <span [class]="'rounded-full px-2.5 py-0.5 text-xs font-semibold ' + (isOn(key) ? 'bg-blue text-white' : 'bg-subtle text-dim')">{{ isOn(key) ? text.active : text.inactive }}</span>
            </div>
            @if (!isOn(key)) {
              <button type="button" (click)="ask(labels[key])" class="cursor-pointer self-start text-sm font-semibold text-blue-strong underline-offset-4 hover:underline dark:text-blue-soft">{{ text.ask }} →</button>
            }
          </li>
        }
      </ul>
    </bva-admin-card>
    <bva-admin-card [title]="text.agentsTitle" [lead]="agentsOn() ? text.agentsOn : text.agentsOff">
      <bva-button [to]="agents">{{ text.agentsCta }}</bva-button>
    </bva-admin-card>
  `,
})
export class PanelModules {
  readonly active = input.required<readonly string[]>()
  readonly company = input.required<string>()
  private readonly navigate = useNavigate()
  protected readonly text = panel.modules
  protected readonly labels = MODULE_LABELS
  protected readonly all = Object.keys(MODULE_LABELS) as ModuleKey[]
  protected readonly agents = PATHS.agents
  protected readonly agentsOn = computed(() => this.active().includes('ai_agents'))
  protected readonly isOn = (key: string) => this.active().includes(key)
  protected ask(module: string) {
    const prefill: ContactPrefill = { prefill: { message: this.text.askMessage(module, this.company()), business: this.company(), offering: 'modular' } }
    void this.navigate(PATHS.contact, { state: prefill })
  }
}
