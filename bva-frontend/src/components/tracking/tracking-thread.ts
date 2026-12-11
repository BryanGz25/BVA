import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core'
import { Button } from '../ui/button'
import { TextArea } from '../ui/text-area'
import { StatusMessage } from '../ui/status-message'
import { isClosedRequest } from '../../hooks/useTracking'
import { tracking } from '../../content/es'
import type { TrackedRequest } from '../../services/trackingService'

const MOMENT = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

/** Conversación de una solicitud: lo que escribió la persona, las respuestas de BVA y un mensaje nuevo. */
@Component({
  selector: 'bva-tracking-thread',
  imports: [Button, TextArea, StatusMessage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section aria-labelledby="seguimiento-conversacion" class="flex flex-col gap-5 rounded-lg border border-line bg-white p-6">
      <header class="flex flex-col gap-1">
        <h2 id="seguimiento-conversacion" class="text-[1.15rem]">{{ text.title }}</h2>
        <p class="text-[0.9rem] text-muted">{{ text.lead }}</p>
      </header>

      <ol class="m-0 flex list-none flex-col gap-3 p-0" aria-live="polite">
        @if (request().message; as original) {
          <li class="flex flex-col gap-1 self-end rounded-md bg-mist p-4 sm:max-w-[85%]">
            <span class="text-[0.75rem] font-semibold text-muted">{{ text.original }} · {{ moment(request().createdAt) }}</span>
            <p class="wrap-break-word whitespace-pre-wrap">{{ original }}</p>
          </li>
        }
        @for (m of request().messages; track m.id) {
          <li [class]="'flex flex-col gap-1 rounded-md p-4 sm:max-w-[85%] ' + (m.sender === 'bva' ? 'self-start border border-blue/30 bg-[rgba(47,91,255,0.06)]' : 'self-end bg-mist')">
            <span class="text-[0.75rem] font-semibold text-muted">{{ m.sender === 'bva' ? text.bva : text.you }} · {{ moment(m.createdAt) }}</span>
            <p class="wrap-break-word whitespace-pre-wrap">{{ m.body }}</p>
          </li>
        }
      </ol>
      @if (!hasReplies()) {
        <p class="text-[0.85rem] text-muted">{{ text.empty }}</p>
      }

      @if (closed()) {
        <p class="rounded-md bg-mist p-4 text-[0.9rem]">{{ text.closed }}</p>
      } @else {
        <form (submit)="send.emit($event)" novalidate class="flex flex-col gap-3">
          <bva-text-area id="seguimiento-mensaje" name="body" [label]="text.label" [(value)]="reply" />
          <div class="flex flex-wrap items-center gap-3">
            <bva-button type="submit" [disabled]="sending() || !reply().trim()">{{ sending() ? text.sending : text.send }}</bva-button>
            <bva-status-message [tone]="failed() ? 'error' : 'neutral'">{{ feedback() }}</bva-status-message>
          </div>
        </form>
      }
    </section>
  `,
})
export class TrackingThread {
  readonly request = input.required<TrackedRequest>()
  readonly reply = model.required<string>()
  readonly sending = input(false)
  readonly failed = input(false)
  readonly feedback = input('')
  readonly send = output<Event>()
  protected readonly text = tracking.thread
  protected readonly closed = computed(() => isClosedRequest(this.request().status))
  protected readonly hasReplies = computed(() => this.request().messages.some((m) => m.sender === 'bva'))
  protected moment(iso: string) {
    return MOMENT.format(new Date(iso))
  }
}
