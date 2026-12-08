import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { PanelState } from './panel-state'
import { WhatsappLink } from './whatsapp-link'
import { Feedback, SelectField } from '../admin/live-ui'
import type { WhatsappConnectionState } from '../../hooks/useWhatsappConnection'
import type { WhatsappPurpose } from '../../services/whatsappConnectionService'
import { formatColones } from '../../utils/pricing'
import { panel } from '../../content/es'

/** Número de WhatsApp de la empresa. Lo usan el panel (dueño y administrador) y /admin. */
@Component({
  selector: 'bva-whatsapp-connection',
  imports: [AdminCard, PanelState, WhatsappLink, Feedback, SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      @if (c().connection(); as connection) {
        @if (!connection.enabled) {
          <p class="m-0 text-sm text-dim">{{ admin() ? text.offAdmin : text.off(colones(+connection.monthlyPrice)) }}</p>
        } @else if (!connection.configured) {
          <p class="m-0 text-sm text-dim">{{ text.notConfigured }}</p>
        } @else {
          <div class="grid gap-4">
            <bva-whatsapp-link [c]="c()" />
            <div class="max-w-xs">
              <bva-select-field [label]="text.purpose" [value]="connection.purpose" [disabled]="c().action.busy()" (changed)="c().setPurpose($any($event))">
                @for (key of purposes; track key) {
                  <option [value]="key">{{ text.purposes[key] }}</option>
                }
              </bva-select-field>
            </div>
          </div>
        }
      } @else {
        <bva-panel-state [loading]="c().loading()" [error]="c().error()" (retry)="c().reload()" />
      }
      <div class="mt-3" aria-live="polite"><bva-feedback [state]="c().action.state()" /></div>
    </bva-admin-card>
  `,
})
export class WhatsappConnection {
  readonly c = input.required<WhatsappConnectionState>()
  readonly admin = input(false)
  protected readonly text = panel.whatsapp.connection
  protected readonly colones = formatColones
  protected readonly purposes = Object.keys(panel.whatsapp.connection.purposes) as WhatsappPurpose[]
}
