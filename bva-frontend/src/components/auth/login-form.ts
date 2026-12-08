import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { Button } from '../ui/button'
import { TextInput } from '../ui/text-input'
import { StatusMessage } from '../ui/status-message'
import { AuthLinks } from './auth-links'
import { PasswordField } from './password-field'
import { PATHS } from '../../routing/paths'
import { account, login } from '../../content/es'
import type { LoginFormApi } from '../../hooks/useLoginForm'

/** Formulario de inicio de sesión: la lógica vive en useLoginForm (la página lo comparte con la tarjeta). */
@Component({
  selector: 'bva-login-form',
  imports: [Button, TextInput, StatusMessage, AuthLinks, PasswordField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <form class="flex flex-col gap-5" (submit)="form().submit($event)" novalidate>
      <bva-text-input id="login-email" name="email" type="email" [label]="text.email" autocomplete="username" [value]="form().values().email" (valueChange)="form().setField('email', $event)" [required]="true" />
      <bva-password-field id="login-password" [label]="text.password" autocomplete="current-password" [value]="form().values().password" (valueChange)="form().setField('password', $event)" />
      @if (form().choices(); as choices) {
        <fieldset class="flex flex-col gap-2">
          <legend class="mb-2 text-sm font-semibold">{{ text.chooseLabel }}</legend>
          @for (choice of choices; track choice.slug ?? 'bva') {
            <bva-button variant="ghost" [disabled]="sending()" className="w-full justify-between" (click)="form().choose(choice.slug)">{{ choice.name }} →</bva-button>
          }
        </fieldset>
      } @else {
        <bva-button type="submit" [disabled]="sending()" className="w-full">{{ sending() ? text.sending : text.submit + ' →' }}</bva-button>
      }
      <!-- En un div: StatusMessage trae una base flexible pensada para ir en fila. -->
      <div>
        <bva-status-message [tone]="tone()">{{ form().message() }}</bva-status-message>
      </div>
      <bva-auth-links [links]="links" />
    </form>
  `,
})
export class LoginForm {
  readonly form = input.required<LoginFormApi>()
  protected readonly text = login.form
  protected readonly links = [{ to: PATHS.forgotPassword, label: account.links.forgot }]
  protected readonly sending = computed(() => this.form().status() === 'sending' || this.form().status() === 'ok')
  protected readonly tone = computed(() => {
    const status = this.form().status()
    return status === 'ok' ? 'ok' : status === 'error' ? 'error' : 'neutral'
  })
}
