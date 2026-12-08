import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { AdminCard, Badge } from './admin-card'
import { WhatsappConnection } from '../panel/whatsapp-connection'
import { BTN_LINE, BTN_MAIN, InputField } from './live-ui'
import { useAdminWhatsapp } from '../../hooks/useAdminWhatsapp'
import { adminLive } from '../../content/es'

/** Pestaña WhatsApp de una empresa en /admin: el servicio (activo y mensualidad) y su número. */
@Component({
  selector: 'bva-live-company-whatsapp',
  imports: [AdminCard, Badge, InputField, WhatsappConnection],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="grid gap-6">
      <bva-admin-card [title]="text.title" [lead]="text.lead">
        @if (w.c.connection(); as connection) {
          <div class="grid gap-4">
            <div class="flex flex-wrap items-center gap-3">
              <bva-badge [label]="connection.enabled ? text.active : text.inactive" />
              @if (connection.enabled) {
                <button type="button" [class]="line" [disabled]="w.c.action.busy()" (click)="w.toggle(false)">{{ text.disable }}</button>
              } @else {
                <button type="button" [class]="main" [disabled]="w.c.action.busy()" (click)="w.toggle(true)">{{ text.enable }}</button>
              }
            </div>
            @if (connection.enabled) {
              <p class="m-0 text-xs text-dim">{{ text.disableHelp }}</p>
            }
            <form class="flex flex-wrap items-end gap-3" (submit)="save($event)">
              <bva-input-field [label]="text.price" [value]="w.price()" type="number" (changed)="w.setPrice($event)" />
              <button type="submit" [class]="line" [disabled]="w.c.action.busy() || !w.priceValid()">{{ text.savePrice }}</button>
            </form>
          </div>
        }
      </bva-admin-card>
      <bva-whatsapp-connection [c]="w.c" [admin]="true" />
    </div>
  `,
})
export class LiveCompanyWhatsapp {
  readonly tenantId = input.required<string>()
  protected readonly text = adminLive.detail.whatsapp
  protected readonly line = BTN_LINE
  protected readonly main = BTN_MAIN
  protected readonly w = useAdminWhatsapp(() => this.tenantId())

  protected save(event: Event) {
    event.preventDefault()
    void this.w.savePrice()
  }
}
