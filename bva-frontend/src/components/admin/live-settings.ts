import { ChangeDetectionStrategy, Component } from '@angular/core'
import { AdminCard } from './admin-card'
import { PanelState } from '../panel/panel-state'
import { SettingsPricing } from './settings-pricing'
import { BTN_MAIN, Feedback, InputField } from './live-ui'
import { useAdminSettings } from '../../hooks/useAdminSettings'
import { adminLive } from '../../content/es'

/** Configuración de la plataforma: precios del sitio y ajustes de soporte. Solo el dueño los cambia. */
@Component({
  selector: 'bva-live-settings',
  imports: [AdminCard, PanelState, SettingsPricing, Feedback, InputField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-6' },
  template: `
    @if (s.current()) {
      <p class="m-0 text-sm text-dim">{{ text.ownerOnly }}</p>
      <bva-settings-pricing [s]="s" />
      <bva-admin-card [title]="text.supportTitle" [lead]="text.supportLead">
        <form novalidate (submit)="$event.preventDefault(); s.saveSupport()" class="grid gap-4">
          <div class="grid gap-4 sm:grid-cols-2">
            <bva-input-field [label]="text.hours" type="number" [value]="s.support().hours" (changed)="setSupport('hours', $event)" />
            <bva-input-field [label]="text.notifyEmail" type="email" [value]="s.support().email" (changed)="setSupport('email', $event)" />
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <button type="submit" [disabled]="s.supportState.busy()" [class]="main">{{ text.saveSupport }}</button>
            <bva-feedback [state]="s.supportState.state()" />
          </div>
        </form>
      </bva-admin-card>
    } @else {
      <bva-admin-card [title]="text.title">
        <bva-panel-state [loading]="s.settings.loading()" [error]="s.settings.error()" (retry)="s.settings.reload()" />
      </bva-admin-card>
    }
  `,
})
export class LiveSettings {
  protected readonly text = adminLive.settings
  protected readonly main = BTN_MAIN
  protected readonly s = useAdminSettings()
  protected setSupport(key: 'hours' | 'email', value: string) {
    this.s.support.update((v) => ({ ...v, [key]: value }))
  }
}
