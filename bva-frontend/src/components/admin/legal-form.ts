import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { BTN_LINE, BTN_MAIN, Feedback, INPUT, InputField } from './live-ui'
import type { AdminLegalState } from '../../hooks/useAdminLegal'
import { LEGAL_LIMITS } from '../../utils/legalForm'
import { adminLive } from '../../content/es'

/** Borrador de una versión nueva, con confirmación antes de publicar. */
@Component({
  selector: 'bva-legal-form',
  imports: [Feedback, InputField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <form novalidate (submit)="submit($event)" class="grid gap-3">
      <div class="grid gap-3 sm:grid-cols-[12rem_minmax(0,1fr)]">
        <bva-input-field [label]="text.version" [value]="l().form().version" (changed)="l().change('version', $event)" />
        <bva-input-field [label]="text.titleField" [value]="l().form().title" (changed)="l().change('title', $event)" />
      </div>
      <label class="grid gap-1 text-xs font-semibold">
        {{ text.body }}
        <textarea rows="16" [attr.maxlength]="limit" [value]="l().form().body" (input)="l().change('body', $any($event.target).value)" [class]="input + ' py-2'"></textarea>
        <span class="font-normal text-dim">{{ text.count(l().form().body.length, limit) }}</span>
      </label>
      @if (l().confirming(); as c) {
        <div role="alertdialog" [attr.aria-label]="text.question(c.version)" class="flex flex-wrap items-center gap-2">
          <span class="text-sm font-semibold">{{ text.question(c.version) }}</span>
          <button type="button" [disabled]="l().busy()" (click)="l().publish()" [class]="main">{{ text.yes }}</button>
          <button type="button" [disabled]="l().busy()" (click)="l().cancel()" [class]="line">{{ text.no }}</button>
        </div>
      } @else {
        <button type="submit" [disabled]="l().busy()" [class]="main + ' min-h-10 w-fit'">{{ text.publish }}</button>
      }
      <bva-feedback [state]="l().state()" />
    </form>
  `,
})
export class LegalForm {
  readonly l = input.required<AdminLegalState>()
  protected readonly text = adminLive.legal
  protected readonly limit = LEGAL_LIMITS.body
  protected readonly input = INPUT
  protected readonly main = BTN_MAIN
  protected readonly line = BTN_LINE

  protected submit(event: Event) {
    event.preventDefault()
    this.l().review()
  }
}
