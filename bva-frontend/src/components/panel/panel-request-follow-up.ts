import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { PanelState } from './panel-state'
import { BTN_MAIN, Feedback, INPUT, SelectField, formatMoment } from '../admin/live-ui'
import { useRequestFollowUp } from '../../hooks/useRequestFollowUp'
import type { RequestStatus } from '../../services/panelExtrasService'
import { panel, panelExtras } from '../../content/es'

/** Estado, responsable y notas internas de una solicitud de un cliente. */
@Component({
  selector: 'bva-panel-request-follow-up',
  imports: [PanelState, Feedback, SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (!f.followUp() || f.error()) {
      <div class="border-t border-edge pt-3 md:col-span-4">
        @if (f.error()) {
          <p role="alert" class="mb-2 text-sm text-error">{{ text.loadFailed }}</p>
        } @else {
          <p class="mb-2 text-sm text-dim">{{ text.loading }}</p>
        }
        <bva-panel-state [loading]="f.loading()" [error]="f.error()" (retry)="f.reload()" />
      </div>
    } @else if (f.followUp(); as data) {
      <div class="grid gap-3 border-t border-edge pt-3 text-sm md:col-span-4">
        <div class="grid gap-3 sm:grid-cols-2">
          <bva-select-field [label]="text.status" [value]="data.request.status" [disabled]="f.busy()" (changed)="f.update({ status: $any($event) })">
            @for (s of statuses; track s[0]) {
              <option [value]="s[0]">{{ s[1] }}</option>
            }
          </bva-select-field>
          <bva-select-field [label]="text.assignee" [value]="data.request.assignedTo ?? ''" [disabled]="f.busy()" (changed)="f.update({ assignedTo: $event || null })">
            <option value="">{{ text.nobody }}</option>
            @for (p of f.assignees(); track p.id) {
              <option [value]="p.id">{{ p.fullName }}</option>
            }
          </bva-select-field>
        </div>
        <div>
          <h3 class="font-semibold">{{ text.notes }}</h3>
          <p class="text-xs text-dim">{{ text.notesHelp }}</p>
        </div>
        @if (data.notes.length === 0) {
          <p class="text-dim">{{ text.noNotes }}</p>
        }
        <ul class="m-0 grid list-none gap-2 p-0">
          @for (n of data.notes; track n.id) {
            <li class="rounded-md bg-subtle p-3">
              <p class="wrap-break-word whitespace-pre-wrap">{{ n.body }}</p>
              <span class="text-xs text-dim">{{ n.author ? n.author + ' · ' : '' }}{{ moment(n.createdAt) }}</span>
            </li>
          }
        </ul>
        <form novalidate (submit)="$event.preventDefault(); f.addNote()" class="grid items-end gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <label class="flex flex-col gap-1 text-xs font-semibold">
            {{ text.note }}
            <textarea rows="2" maxlength="2000" [value]="f.note()" (input)="f.note.set($any($event.target).value)" [class]="input + ' py-2'"></textarea>
          </label>
          <button type="submit" [disabled]="f.busy() || !f.note().trim()" [class]="main + ' min-h-10'">{{ text.addNote }}</button>
        </form>
        <bva-feedback [state]="f.state()" />
      </div>
    }
  `,
})
export class PanelRequestFollowUp {
  readonly id = input.required<number | string>()
  readonly status = output<{ id: string; status: RequestStatus }>()
  protected readonly text = panelExtras.requests
  protected readonly statuses = Object.entries(panel.requests.statuses)
  protected readonly input = INPUT
  protected readonly main = BTN_MAIN
  protected readonly moment = formatMoment
  protected readonly f = useRequestFollowUp(
    () => this.id(),
    (id, status) => this.status.emit({ id, status }),
  )
}
