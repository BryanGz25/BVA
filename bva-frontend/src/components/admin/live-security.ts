import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { AdminCard } from './admin-card'
import { PanelState } from '../panel/panel-state'
import { BTN_LINE, BTN_MAIN, Feedback, InputField, formatMoment } from './live-ui'
import { useAdminSecurity } from '../../hooks/useAdminSecurity'
import { adminLive } from '../../content/es'

/** Bloqueos (liberar o bloquear una IP) y sesiones abiertas (cerrarlas). */
@Component({
  selector: 'bva-live-security',
  imports: [AdminCard, PanelState, Feedback, InputField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="grid gap-6">
      <bva-feedback [state]="s.state()" />
      <bva-admin-card [title]="text.blocksTitle" [lead]="text.blocksLead">
        <bva-panel-state [loading]="s.blocks.loading() && !s.blocks.data()" [error]="s.blocks.error()" [empty]="!s.blocks.loading() && !s.blocks.error() && blocks().length === 0" [emptyText]="text.noBlocks" (retry)="s.blocks.reload()" />
        <ul class="m-0 grid list-none gap-2 p-0">
          @for (b of blocks(); track b.id) {
            <li [class]="row">
              <span class="flex min-w-0 flex-col">
                <span class="font-semibold break-all">{{ b.label }}</span>
                <span class="text-xs text-dim">{{ b.reason }} · {{ moment(b.createdAt) }}</span>
              </span>
              <button type="button" [disabled]="s.busy()" (click)="s.release(b.id)" [attr.aria-label]="text.release + ' ' + b.label" [class]="line">{{ text.release }}</button>
            </li>
          }
        </ul>
        <form novalidate (submit)="block($event)" class="mt-5 grid items-end gap-3 border-t border-edge pt-4 sm:grid-cols-[12rem_minmax(0,1fr)_auto]">
          <h3 class="text-sm font-semibold sm:col-span-3">{{ text.manualTitle }}</h3>
          <bva-input-field [label]="text.ip" [value]="s.ip()" (changed)="s.setIp($event)" />
          <bva-input-field [label]="text.reason" [value]="s.reason()" (changed)="s.setReason($event)" />
          <button type="submit" [disabled]="s.busy()" [class]="main + ' min-h-10'">{{ text.block }}</button>
        </form>
      </bva-admin-card>
      <bva-admin-card [title]="text.sessionsTitle" [lead]="text.sessionsLead">
        <bva-panel-state [loading]="s.sessions.loading() && !s.sessions.data()" [error]="s.sessions.error()" [empty]="!s.sessions.loading() && !s.sessions.error() && sessions().length === 0" [emptyText]="text.noSessions" (retry)="s.sessions.reload()" />
        <ul class="m-0 grid list-none gap-2 p-0">
          @for (x of sessions(); track x.id) {
            <li [class]="row">
              <span class="flex min-w-0 flex-col">
                <span class="font-semibold wrap-anywhere">{{ x.email ?? text.sessionRow(text.sessionKinds[x.kind], '' + x.subjectId) }}</span>
                <span class="text-xs text-dim">{{ x.email ? (x.tenantName ?? text.sessionKinds[x.kind]) + ' · ' : '' }}{{ x.ip }} · {{ moment(x.lastActivityAt) }}</span>
              </span>
              <button type="button" [disabled]="s.busy()" (click)="s.revoke(x.id)" [attr.aria-label]="text.revoke + ' ' + (x.email ?? x.ip)" [class]="line">{{ text.revoke }}</button>
            </li>
          }
        </ul>
      </bva-admin-card>
    </div>
  `,
})
export class LiveSecurity {
  protected readonly text = adminLive.security
  protected readonly row = 'flex flex-wrap items-center justify-between gap-3 rounded-md border border-edge p-3 text-sm'
  protected readonly line = BTN_LINE
  protected readonly main = BTN_MAIN
  protected readonly moment = formatMoment
  protected readonly s = useAdminSecurity()
  protected readonly blocks = computed(() => this.s.blocks.data()?.items ?? [])
  protected readonly sessions = computed(() => this.s.sessions.data()?.items ?? [])

  protected block(event: Event) {
    event.preventDefault()
    void this.s.block()
  }
}
