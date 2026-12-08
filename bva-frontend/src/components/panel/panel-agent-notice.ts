import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { Button } from '../ui/button'
import { whatsappUrl } from '../../config/site'
import { panelExtras } from '../../content/es'

/**
 * Explica la relación entre el módulo de agentes y las licencias cuando la empresa no tiene ninguna:
 * con el módulo activo hay que pedir a BVA que active agentes; sin él, se ofrece pedirlo.
 */
@Component({
  selector: 'bva-panel-agent-notice',
  imports: [Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-blue bg-[rgba(47,91,255,0.06)] p-4 text-sm' },
  template: `
    <p class="min-w-0 flex-1 basis-72">{{ moduleOn() ? text.moduleNoLicenses : text.noModule }}</p>
    <bva-button [href]="url()">{{ text.contact }} ↗</bva-button>
  `,
})
export class PanelAgentNotice {
  readonly moduleOn = input.required<boolean>()
  readonly company = input.required<string>()
  protected readonly text = panelExtras.agents
  protected readonly url = () => whatsappUrl(panelExtras.agents.contactMessage(this.company()))
}
