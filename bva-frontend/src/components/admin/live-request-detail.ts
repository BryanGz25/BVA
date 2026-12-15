import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { PanelState } from '../panel/panel-state'
import { LiveRequestThread } from './live-request-thread'
import { BTN_MAIN, Feedback, InputField, SelectField, formatMoment } from './live-ui'
import { useAdminRequest } from '../../hooks/useAdminCrm'
import type { Id } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'

/** Estado, conversación con el cliente y notas internas de BVA de una solicitud. */
@Component({
  selector: 'bva-live-request-detail',
  imports: [PanelState, Feedback, InputField, SelectField, LiveRequestThread],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (r.detail.data(); as data) {
      <div class="grid gap-3 border-t border-edge pt-3">
        <div class="flex">
          <bva-select-field [label]="text.status" [value]="data.request.status" [disabled]="r.busy()" (changed)="r.setStatus($any($event))">
            @for (o of statuses; track o[0]) { <option [value]="o[0]">{{ o[1] }}</option> }
          </bva-select-field>
        </div>
        <bva-live-request-thread
          [original]="data.request.message"
          [messages]="data.messages ?? []"
          [trackingCode]="data.trackingCode"
          [reply]="r.reply()"
          [busy]="r.busy()"
          (replyChange)="r.setReply($event)"
          (send)="r.sendReply()"
        />
        <h3 class="mt-2 text-sm font-semibold">{{ text.notes }}</h3>
        @if (data.notes.length === 0) {
          <p class="text-dim">{{ text.noNotes }}</p>
        }
        <ul class="m-0 grid list-none gap-2 p-0">
          @for (n of data.notes; track n.id) {
            <li class="rounded-md bg-subtle p-3">
              <p class="wrap-break-word whitespace-pre-wrap">{{ n.body }}</p>
              <span class="text-xs text-dim">{{ moment(n.createdAt) }}</span>
            </li>
          }
        </ul>
        <form novalidate (submit)="add($event)" class="grid items-end gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <bva-input-field [label]="text.note" [value]="r.note()" (changed)="r.setNote($event)" />
          <button type="submit" [disabled]="r.busy() || !r.note().trim()" [class]="main + ' min-h-10'">{{ text.addNote }}</button>
        </form>
        <bva-feedback [state]="r.state()" />
      </div>
    } @else {
      <bva-panel-state [loading]="r.detail.loading()" [error]="r.detail.error()" [empty]="false" emptyText="" (retry)="r.detail.reload()" />
    }
  `,
})
export class LiveRequestDetail {
  readonly id = input.required<Id>()
  readonly changed = output<void>()
  protected readonly text = adminLive.requests
  protected readonly statuses = Object.entries(adminLive.requests.statuses)
  protected readonly main = BTN_MAIN
  protected readonly moment = formatMoment
  protected readonly r = useAdminRequest(() => this.id(), () => this.changed.emit())

  protected add(event: Event) {
    event.preventDefault()
    void this.r.addNote()
  }
}
