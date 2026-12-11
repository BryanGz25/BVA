import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { BTN_MAIN, INPUT, SelectField } from './live-ui'
import type { AfterReply, useAdminTicket } from '../../hooks/useAdminTickets'
import { adminLive } from '../../content/es'

/** Responder a la empresa (le llega por correo) o dejar una nota interna del equipo. */
@Component({
  selector: 'bva-ticket-reply',
  imports: [SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @let r = reply();
    @let note = r.kind() === 'note';
    <form novalidate (submit)="$event.preventDefault(); r.send()" class="grid gap-3 rounded-xl border border-edge p-4">
      <fieldset class="m-0 flex flex-wrap gap-4 border-0 p-0 text-sm">
        <legend class="mb-2 text-xs font-semibold">{{ text.kind }}</legend>
        @for (kind of kinds; track kind) {
          <label class="flex cursor-pointer items-center gap-2">
            <input type="radio" name="ticket-kind" [value]="kind" [checked]="r.kind() === kind" (change)="r.kind.set(kind)" />
            {{ kind === 'reply' ? text.reply : text.note }}
          </label>
        }
      </fieldset>
      <label class="flex flex-col gap-1 text-xs font-semibold">
        {{ text.message }}
        <textarea [value]="r.body()" rows="5" maxlength="5000" (input)="r.body.set($any($event.target).value)" [class]="input + ' min-h-32 py-2 leading-relaxed'"></textarea>
        <span class="font-normal text-dim">{{ note ? text.noteHelp : text.replyHelp }}</span>
      </label>
      <div class="flex flex-wrap items-end gap-3">
        @if (!note) {
          <bva-select-field [label]="text.after" [value]="r.after()" (changed)="r.after.set($any($event))">
            @for (o of afterOptions; track o[0]) {
              <option [value]="o[0]">{{ o[1] }}</option>
            }
          </bva-select-field>
        }
        <button type="submit" [disabled]="r.busy() || !r.body().trim()" [class]="main + ' min-h-10'">{{ note ? text.saveNote : text.send }}</button>
      </div>
    </form>
  `,
})
export class TicketReply {
  readonly reply = input.required<ReturnType<typeof useAdminTicket>>()
  protected readonly text = adminLive.support
  protected readonly kinds = ['reply', 'note'] as const
  protected readonly afterOptions = Object.entries(adminLive.support.afterOptions) as [AfterReply, string][]
  protected readonly input = INPUT
  protected readonly main = BTN_MAIN
}
