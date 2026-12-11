import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { PanelState } from './panel-state'
import { TicketThread, type ThreadMessage } from '../admin/ticket-thread'
import { BTN_LINE, BTN_MAIN, Feedback, INPUT } from '../admin/live-ui'
import { useMyTicket } from '../../hooks/useSupportTickets'
import { panel } from '../../content/es'

const text = panel.support

/** Conversación de un ticket con BVA: responder o darlo por resuelto. */
@Component({
  selector: 'bva-panel-ticket',
  imports: [PanelState, TicketThread, Feedback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (t.detail.data(); as data) {
      <div class="grid gap-3 border-t border-edge pt-3">
        <bva-ticket-thread [messages]="thread()" />
        @if (data.ticket.status === 'closed') {
          <p class="m-0 text-sm text-dim">{{ text.closedNote }}</p>
        } @else {
          <form novalidate (submit)="$event.preventDefault(); t.send()" class="grid gap-2">
            <label class="flex flex-col gap-1 text-xs font-semibold">
              {{ text.replyLabel }}
              <textarea [value]="t.reply()" rows="3" maxlength="5000" (input)="t.reply.set($any($event.target).value)" [class]="input + ' min-h-24 py-2 leading-relaxed'"></textarea>
            </label>
            <div class="flex flex-wrap items-center gap-3">
              <button type="submit" [disabled]="t.busy() || !t.reply().trim()" [class]="main + ' min-h-10'">{{ text.sendReply }}</button>
              @if (data.ticket.status !== 'resolved') {
                <button type="button" [disabled]="t.busy()" (click)="t.resolve()" [class]="line + ' min-h-10'">{{ text.resolve }}</button>
              }
            </div>
          </form>
        }
        <bva-feedback [state]="t.state()" />
      </div>
    } @else {
      <bva-panel-state [loading]="t.detail.loading()" [error]="t.detail.error()" (retry)="t.detail.reload()" />
    }
  `,
})
export class PanelTicket {
  readonly id = input.required<string>()
  readonly changed = output<void>()
  protected readonly text = text
  protected readonly input = INPUT
  protected readonly main = BTN_MAIN
  protected readonly line = BTN_LINE
  protected readonly t = useMyTicket(() => this.id(), () => this.changed.emit())
  protected readonly thread = computed<ThreadMessage[]>(() =>
    (this.t.detail.data()?.messages ?? []).map((m) => ({
      id: m.id,
      body: m.body,
      createdAt: m.createdAt,
      side: m.author === 'user' ? 'end' : 'start',
      who: m.author === 'admin' ? `${text.bva}${m.authorName ? ` · ${m.authorName}` : ''}` : m.mine ? text.you : (m.authorName ?? '—'),
    })),
  )
}
