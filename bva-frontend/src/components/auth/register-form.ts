import { ChangeDetectionStrategy, Component, ElementRef, input, viewChild } from '@angular/core'
import { Button } from '../ui/button'
import { StatusMessage } from '../ui/status-message'
import { TextInput } from '../ui/text-input'
import { ChoiceChips } from './choice-chips'
import { LegalChecks } from './legal-checks'
import { PasswordField } from './password-field'
import { RegisterDone } from './register-done'
import { useFocusOnChange } from '../../hooks/useFocusOnChange'
import { SECTOR_COLORS } from '../../utils/authPass'
import { account } from '../../content/es'
import type { RegisterFormApi } from '../../hooks/useRegisterForm'
import type { Sector } from '../../services/accountService'

const text = account.register

/** Alta de empresa en dos pasos; la lógica vive en useRegisterForm (la página la comparte con la tarjeta). */
@Component({
  selector: 'bva-register-form',
  imports: [Button, StatusMessage, TextInput, ChoiceChips, LegalChecks, PasswordField, RegisterDone],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (form().created(); as tenant) {
      <bva-register-done [tenant]="tenant" />
    } @else {
      <form novalidate class="flex flex-col gap-5" (submit)="$event.preventDefault(); form().submit()">
        <div class="flex flex-col gap-2">
          <div class="flex items-baseline justify-between gap-3">
            <h2 #title tabindex="-1" class="text-xl outline-none">{{ text.steps[form().step()] }}</h2>
            <span class="text-[0.8rem] font-semibold text-muted">{{ text.stepOf(form().step() + 1, text.steps.length) }}</span>
          </div>
          <div aria-hidden="true" class="grid grid-cols-2 gap-1.5">
            @for (label of text.steps; track label; let i = $index) {
              <span [class]="'h-1.5 rounded-full transition-colors duration-520 ' + (i <= form().step() ? 'bg-blue' : 'bg-line')"></span>
            }
          </div>
        </div>

        @if (form().step() === 0) {
          <div class="flex animate-slide-in flex-col gap-4">
            <bva-text-input id="reg-company" name="organization" [label]="text.companyName" autocomplete="organization" [maxlength]="150" [value]="form().values().companyName" (valueChange)="form().change('companyName', $event)" [required]="true" />
            <bva-choice-chips [label]="text.sector" [value]="form().values().sector" [options]="sectors" (changed)="form().change('sector', $any($event))" />
          </div>
        } @else {
          <div class="flex animate-slide-in flex-col gap-4">
            <bva-text-input id="reg-name" name="name" [label]="text.fullName" autocomplete="name" [maxlength]="120" [value]="form().values().fullName" (valueChange)="form().change('fullName', $event)" [required]="true" />
            <bva-text-input id="reg-email" name="email" type="email" [label]="text.email" autocomplete="username" [maxlength]="254" [value]="form().values().email" (valueChange)="form().change('email', $event)" [required]="true" />
            <bva-password-field id="reg-password" [label]="text.password" autocomplete="new-password" [value]="form().values().password" (valueChange)="form().change('password', $event)" />
            <bva-legal-checks [values]="form().values()" (changed)="form().change($event[0], $event[1])" />
          </div>
        }

        <div class="flex items-center gap-3">
          @if (form().step() === 1) {
            <bva-button variant="ghost" [disabled]="sending()" (click)="form().back()">← {{ text.back }}</bva-button>
          }
          <bva-button type="submit" [disabled]="sending()" className="flex-1">
            {{ form().step() === 0 ? text.next + ' →' : sending() ? text.sending : text.submit }}
          </bva-button>
        </div>
        <div>
          <bva-status-message [tone]="form().state().status === 'error' ? 'error' : 'neutral'">{{ form().state().message }}</bva-status-message>
        </div>
      </form>
    }
  `,
})
export class RegisterForm {
  readonly form = input.required<RegisterFormApi>()
  private readonly title = viewChild<ElementRef<HTMLHeadingElement>>('title')
  protected readonly text = text
  protected readonly sectors = (Object.keys(text.sectors) as Sector[]).map((value) => ({
    value,
    label: text.sectors[value],
    color: SECTOR_COLORS[value],
  }))
  protected readonly sending = () => this.form().state().status === 'sending'
  constructor() {
    useFocusOnChange(() => this.title()?.nativeElement, () => this.form().step())
  }
}
