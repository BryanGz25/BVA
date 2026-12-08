import { ChangeDetectionStrategy, Component } from '@angular/core'
import { AuthLinks } from './auth-links'
import { SubmitRow } from '../ui/submit-row'
import { TextInput } from '../ui/text-input'
import { useForgotPassword } from '../../hooks/usePasswordRecovery'
import { PATHS } from '../../routing/paths'
import { account } from '../../content/es'

/** Pide el enlace para restablecer la contraseña. */
@Component({
  selector: 'bva-forgot-form',
  imports: [AuthLinks, SubmitRow, TextInput],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <form novalidate class="flex flex-col gap-5" (submit)="$event.preventDefault(); form.submit()">
      <bva-text-input id="forgot-email" name="email" type="email" [label]="text.email" autocomplete="username" [(value)]="form.email" [required]="true" />
      <bva-submit-row [state]="form.state()" [label]="text.submit" [sendingLabel]="text.sending" />
      <bva-auth-links [links]="links" />
    </form>
  `,
})
export class ForgotForm {
  protected readonly text = account.forgot
  protected readonly links = [{ to: PATHS.login, label: account.links.backToLogin }]
  protected readonly form = useForgotPassword()
}
