import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { AuthLinks } from './auth-links'
import { SubmitRow } from '../ui/submit-row'
import { TextInput } from '../ui/text-input'
import { useResetPassword } from '../../hooks/usePasswordRecovery'
import { PATHS } from '../../routing/paths'
import { account } from '../../content/es'

/** Contraseña nueva con el token del enlace recibido por correo. */
@Component({
  selector: 'bva-reset-form',
  imports: [AuthLinks, SubmitRow, TextInput],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (!token()) {
      <p role="alert" class="text-error">{{ text.noToken }}</p>
      <bva-auth-links [links]="links" />
    } @else {
      <form novalidate class="flex flex-col gap-5" (submit)="$event.preventDefault(); form.submit()">
        <bva-text-input id="reset-password" name="password" type="password" [label]="text.password" autocomplete="new-password" [(value)]="form.password" [required]="true" />
        <bva-text-input id="reset-confirm" name="confirm" type="password" [label]="text.confirm" autocomplete="new-password" [(value)]="form.confirm" [required]="true" />
        <bva-submit-row [state]="form.state()" [label]="text.submit" [sendingLabel]="text.sending" />
        <bva-auth-links [links]="links" />
      </form>
    }
  `,
})
export class ResetForm {
  readonly token = input.required<string>()
  protected readonly text = account.reset
  protected readonly links = [
    { to: PATHS.login, label: account.links.backToLogin },
    { to: PATHS.forgotPassword, label: account.links.askAgain },
  ]
  protected readonly form = useResetPassword(() => this.token())
}
