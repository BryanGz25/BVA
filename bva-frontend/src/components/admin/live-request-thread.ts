import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { BTN_MAIN, INPUT, formatMoment } from './live-ui'
import type { AdminMessage } from '../../services/adminCrmService'
import { adminLive } from '../../content/es'

/** Conversación con el cliente de una solicitud: lo que escribió, las respuestas de BVA y responder. */
@Component({
  selector: 'bva-live-request-thread',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-2' },
  template: `
    <h3 class="text-sm font-semibold">{{ text.thread }}</h3>
    <p class="text-xs text-dim">
      {{ text.threadHelp }}
      @if (trackingCode()) { <span class="font-mono">{{ text.trackingCode(trackingCode()!) }}</span> }
    </p>
    @if (original()) {
      <div class="rounded-md bg-subtle p-3">
        <span class="text-xs font-semibold text-dim">{{ text.fromClient }}</span>
        <p class="wrap-break-word whitespace-pre-wrap">{{ original() }}</p>
      </div>
    }
    @if (messages().length === 0) {
      <p class="text-dim">{{ text.noMessages }}</p>
    }
    <ul class="m-0 grid list-none gap-2 p-0">
      @for (m of messages(); track m.id) {
        <li [class]="'rounded-md p-3 ' + (m.sender === 'bva' ? 'border border-blue/40 bg-blue/10' : 'bg-subtle')">
          <span class="text-xs font-semibold text-dim">{{ m.sender === 'bva' ? text.fromBva : text.fromClient }} · {{ moment(m.createdAt) }}</span>
          <p class="wrap-break-word whitespace-pre-wrap">{{ m.body }}</p>
        </li>
      }
    </ul>
    <form novalidate (submit)="submit($event)" class="grid gap-2">
      <label class="flex flex-col gap-1 text-xs font-semibold">
        {{ text.replyLabel }}
        <textarea rows="3" maxlength="2000" [value]="reply()" [disabled]="busy()" (input)="replyChange.emit($any($event.target).value)" [class]="input + ' py-2'"></textarea>
      </label>
      <button type="submit" [disabled]="busy() || !reply().trim()" [class]="main + ' min-h-10 justify-self-start'">{{ text.reply }}</button>
    </form>
  `,
})
export class LiveRequestThread {
  readonly original = input<string | null>(null)
  readonly messages = input.required<AdminMessage[]>()
  readonly trackingCode = input<string | undefined>()
  readonly reply = input.required<string>()
  readonly busy = input(false)
  readonly replyChange = output<string>()
  readonly send = output<void>()
  protected readonly text = adminLive.requests
  protected readonly main = BTN_MAIN
  protected readonly input = INPUT
  protected readonly moment = formatMoment

  protected submit(event: Event) {
    event.preventDefault()
    this.send.emit()
  }
}
