import { ChangeDetectionStrategy, Component } from '@angular/core'
import { AdminCard, Badge } from './admin-card'
import { PanelState } from '../panel/panel-state'
import { BTN_LINE, BTN_MAIN, Feedback } from './live-ui'
import { useAdminSystem } from '../../hooks/useAdminOps'
import { adminLive } from '../../content/es'

const DOT = { ok: 'bg-success', off: 'bg-dim', error: 'bg-error' } as const

/** Estado del sistema: cada pieza con su estado y detalle, datos del servidor y prueba de correo. */
@Component({
  selector: 'bva-live-system',
  imports: [AdminCard, Badge, PanelState, Feedback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <button card-actions type="button" (click)="s.status.reload()" [disabled]="s.status.loading()" [class]="line">{{ text.reload }}</button>
      @if (s.status.data(); as data) {
        <div class="grid gap-6">
          <ul class="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-3">
            @for (check of data.checks; track check.id) {
              <li class="grid gap-1 rounded-xl border border-edge bg-surface p-4 shadow-sm">
                <div class="flex items-center justify-between gap-2">
                  <span class="flex items-center gap-2 text-sm font-semibold">
                    <span aria-hidden="true" [class]="'size-2.5 rounded-full ' + dot[check.state]"></span>
                    {{ text.names[check.id] }}
                  </span>
                  <bva-badge [label]="text.states[check.state]" />
                </div>
                <span class="text-sm break-words text-dim">{{ check.detail }}{{ check.ms !== undefined ? ' · ' + text.ms(check.ms) : '' }}</span>
              </li>
            }
          </ul>
          <p class="m-0 text-sm text-dim">
            {{ text.runtime }}: {{ text.environment[data.runtime.environment] }} · {{ text.node }} {{ data.runtime.node }} ·
            {{ text.uptime(data.runtime.uptimeMinutes) }} · {{ text.memory(data.runtime.memoryMb) }}
          </p>
          <div class="flex flex-wrap items-center gap-3">
            <button type="button" (click)="s.testMail()" [disabled]="s.busy()" [class]="main">{{ text.smtpTest }}</button>
            <bva-feedback [state]="s.state()" />
          </div>
        </div>
      } @else {
        <bva-panel-state [loading]="s.status.loading()" [error]="s.status.error()" (retry)="s.status.reload()" />
      }
    </bva-admin-card>
  `,
})
export class LiveSystem {
  protected readonly text = adminLive.system
  protected readonly dot = DOT
  protected readonly line = BTN_LINE
  protected readonly main = BTN_MAIN
  protected readonly s = useAdminSystem()
}
