import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminCard } from './admin-card'
import { PanelState } from '../panel/panel-state'
import { BTN_LINE, BTN_MAIN, Feedback, formatDay } from './live-ui'
import { useAdminLicenses } from '../../hooks/useAdminTenants'
import type { Id } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'

/** Licencias de agentes de la empresa, con aviso cuando el módulo y las licencias no coinciden. */
@Component({
  selector: 'bva-live-licenses',
  imports: [AdminCard, PanelState, Feedback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      @if (!l.data()) {
        <bva-panel-state [loading]="l.loading()" [error]="l.error()" [empty]="false" emptyText="" (retry)="l.reload()" />
      } @else {
        <div class="grid gap-3">
          @if (warning()) {
            <p class="rounded-md bg-amber-50 p-3 text-sm text-amber-700">{{ warning() }}</p>
          }
          <p class="text-sm text-dim">{{ text.count(licensed(), list().length) }}</p>
          <bva-feedback [state]="l.state()" />
          <ul class="m-0 grid list-none gap-2 p-0">
            @for (agent of list(); track agent.code) {
              <li class="flex flex-wrap items-center justify-between gap-3 rounded-md border border-edge p-3 text-sm">
                <span class="flex min-w-0 flex-col">
                  <span class="font-semibold">{{ agent.name }}</span>
                  <span class="text-xs text-dim">{{ !agent.licensed ? text.off : agent.activeUntil ? text.until(day(agent.activeUntil)) : text.forever }}</span>
                </span>
                <span class="flex gap-2">
                  @if (agent.licensed) {
                    <button type="button" [disabled]="l.busy()" (click)="l.set(agent.code, false)" [attr.aria-label]="text.end + ' ' + agent.name" [class]="line">{{ text.end }}</button>
                  } @else {
                    <button type="button" [disabled]="l.busy()" (click)="l.set(agent.code, true)" [attr.aria-label]="text.activate + ' ' + agent.name" [class]="main">{{ text.activate }}</button>
                  }
                </span>
              </li>
            }
          </ul>
        </div>
      }
    </bva-admin-card>
  `,
})
export class LiveLicenses {
  readonly tenantId = input.required<Id>()
  readonly modules = input.required<readonly string[]>()
  protected readonly text = adminLive.licenses
  protected readonly line = BTN_LINE
  protected readonly main = BTN_MAIN
  protected readonly day = formatDay
  protected readonly l = useAdminLicenses(() => this.tenantId(), () => this.modules().join(','))
  protected readonly list = computed(() => this.l.data()?.licenses ?? [])
  protected readonly licensed = computed(() => this.list().filter((x) => x.licensed).length)
  protected readonly warning = computed(() => {
    const d = this.l.data()
    if (!d) return ''
    return d.moduleEnabled ? (this.licensed() === 0 ? this.text.moduleNoLicenses : '') : this.text.moduleOff
  })
}
