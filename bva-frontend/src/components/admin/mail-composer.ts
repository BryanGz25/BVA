import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { ToggleChips } from './toggle-chips'
import { BTN_LINE, BTN_MAIN, Feedback, INPUT } from './live-ui'
import type { AdminMailApi } from '../../hooks/useAdminMail'
import { adminLive } from '../../content/es'

const { mail: text } = adminLive

/** Plantilla, asunto y mensaje; el envío pide confirmar con el número de destinatarios. */
@Component({
  selector: 'bva-mail-composer',
  imports: [ToggleChips, Feedback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid content-start gap-5', role: 'region', '[attr.aria-label]': 'text.title' },
  template: `
    @let m = mail();
    <div class="grid gap-2">
      <bva-toggle-chips [label]="text.templates" [options]="templates" [selected]="[m.presetId()]" (toggled)="m.choosePreset($event)" />
      <p class="text-xs text-dim">{{ text.templateHelp }}</p>
    </div>
    <label class="flex flex-col gap-1 text-xs font-semibold">
      {{ text.subject }}
      <input [value]="m.subject()" maxlength="150" (input)="m.subject.set($any($event.target).value)" [class]="input" />
    </label>
    <label class="flex flex-col gap-1 text-xs font-semibold">
      {{ text.body }}
      <textarea [value]="m.body()" rows="12" maxlength="8000" (input)="m.body.set($any($event.target).value)" [class]="input + ' min-h-64 py-2 leading-relaxed'"></textarea>
      <span class="font-normal text-dim">{{ text.bodyHelp }}</span>
    </label>
    <div class="flex flex-wrap items-center gap-3">
      @if (m.confirming() && m.preview(); as p) {
        <p class="text-sm font-semibold">{{ text.confirm(p.recipients) }}</p>
        <button type="button" (click)="m.send()" [class]="main">{{ text.confirmYes }}</button>
        <button type="button" (click)="m.cancel()" [class]="line">{{ text.confirmNo }}</button>
      } @else {
        @let sending = m.state().status === 'sending';
        <button type="button" [disabled]="!m.canSend() || sending" (click)="m.send()" [class]="main + ' disabled:cursor-not-allowed disabled:opacity-50'">
          {{ sending ? text.sending : text.send + ' →' }}
        </button>
      }
    </div>
    <bva-feedback [state]="m.state()" />
  `,
})
export class MailComposer {
  readonly mail = input.required<AdminMailApi>()
  protected readonly text = text
  protected readonly templates = [...text.presets.map((p) => ({ id: p.id, label: p.label })), { id: 'blank', label: text.blank }]
  protected readonly input = INPUT
  protected readonly main = BTN_MAIN
  protected readonly line = BTN_LINE
}
