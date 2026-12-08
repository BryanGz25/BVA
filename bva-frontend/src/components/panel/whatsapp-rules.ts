import { ChangeDetectionStrategy, Component } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { PanelState } from './panel-state'
import { BTN_LINE, BTN_MAIN, Feedback, INPUT } from '../admin/live-ui'
import { useWhatsappRules } from '../../hooks/useWhatsappRules'
import { panel } from '../../content/es'

/** Respuestas automáticas por palabra clave (solo dueño y administrador). */
@Component({
  selector: 'bva-whatsapp-rules',
  imports: [AdminCard, PanelState, Feedback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <form class="mb-6 grid gap-3" (submit)="$event.preventDefault(); r.save()">
        <label class="grid gap-1 text-sm text-fg">
          {{ text.contains }}
          <input [class]="input" required maxlength="200" [value]="r.contains()" [disabled]="r.action.busy()" (input)="r.contains.set($any($event.target).value)" />
        </label>
        <label class="grid gap-1 text-sm text-fg">
          {{ text.reply }}
          <textarea [class]="input + ' py-2'" required maxlength="1200" rows="3" [value]="r.reply()" [disabled]="r.action.busy()" (input)="r.reply.set($any($event.target).value)"></textarea>
        </label>
        <div class="flex flex-wrap gap-2">
          <button type="submit" [class]="main" [disabled]="r.action.busy()">{{ r.editing() ? text.save : text.create }}</button>
          @if (r.editing()) {
            <button type="button" [class]="line" [disabled]="r.action.busy()" (click)="r.cancel()">{{ text.cancel }}</button>
          }
        </div>
        <div aria-live="polite"><bva-feedback [state]="r.action.state()" /></div>
      </form>
      <bva-panel-state [loading]="r.loading()" [error]="r.error()" [empty]="!r.items().length" [emptyText]="text.empty" (retry)="r.reload()" />
      @if (!r.loading() && !r.error() && r.items().length > 0) {
        <ul class="m-0 grid list-none gap-2 p-0">
          @for (rule of r.items(); track rule.id) {
            <li class="grid gap-2 rounded-md border border-edge bg-surface p-3 text-sm text-fg">
              <p class="m-0 wrap-break-word"><span class="text-dim">{{ text.when }}:</span> <strong>{{ rule.contains }}</strong></p>
              <p class="m-0 whitespace-pre-wrap wrap-break-word"><span class="text-dim">{{ text.answer }}:</span> {{ rule.reply }}</p>
              @if (r.asking()?.id === rule.id) {
                <div role="alertdialog" [attr.aria-label]="text.confirm(rule.contains)" class="flex flex-wrap items-center gap-2">
                  <span class="text-xs font-semibold">{{ text.confirm(rule.contains) }}</span>
                  <button type="button" [class]="danger" [disabled]="r.action.busy()" (click)="r.confirmRemove()">{{ text.yes }}</button>
                  <button type="button" [class]="line" [disabled]="r.action.busy()" (click)="r.keep()">{{ text.no }}</button>
                </div>
              } @else {
                <div class="flex flex-wrap gap-2">
                  <button type="button" [class]="line" [disabled]="r.action.busy()" (click)="r.edit(rule)">{{ text.edit }}</button>
                  <button type="button" [class]="line" [disabled]="r.action.busy()" (click)="r.ask(rule)">{{ text.remove }}</button>
                </div>
              }
            </li>
          }
        </ul>
      }
    </bva-admin-card>
  `,
})
export class WhatsappRules {
  protected readonly text = panel.whatsapp.rules
  protected readonly line = BTN_LINE
  protected readonly main = BTN_MAIN
  protected readonly input = INPUT
  protected readonly danger = 'min-h-9 cursor-pointer rounded-md border border-error bg-error px-3 text-xs font-semibold text-white'
  protected readonly r = useWhatsappRules()
}
