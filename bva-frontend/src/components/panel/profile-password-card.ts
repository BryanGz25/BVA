import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { SubmitRow } from '../ui/submit-row'
import { TextInput } from '../ui/text-input'
import { useChangePassword } from '../../hooks/useProfile'
import { account } from '../../content/es'

/** Cambiar la contraseña. El correo va oculto para que el gestor de contraseñas sepa de qué cuenta es. */
@Component({
  selector: 'bva-profile-password-card',
  imports: [AdminCard, SubmitRow, TextInput],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-card [title]="text.passwordTitle" [lead]="text.passwordLead">
      <form novalidate class="grid gap-4" (submit)="$event.preventDefault(); form.submit()">
        <input type="email" name="username" autocomplete="username" [value]="email()" readonly hidden />
        <bva-text-input id="profile-current" name="current" type="password" [label]="text.current" autocomplete="current-password" [value]="form.values().current" (valueChange)="form.change('current', $event)" />
        <bva-text-input id="profile-next" name="next" type="password" [label]="text.next" autocomplete="new-password" [value]="form.values().next" (valueChange)="form.change('next', $event)" />
        <bva-text-input id="profile-confirm" name="confirm" type="password" [label]="text.confirm" autocomplete="new-password" [value]="form.values().confirm" (valueChange)="form.change('confirm', $event)" />
        <bva-submit-row [state]="form.state()" [label]="text.change" [sendingLabel]="text.saving" />
      </form>
    </bva-admin-card>
  `,
})
export class ProfilePasswordCard {
  readonly email = input.required<string>()
  protected readonly text = account.profile
  protected readonly form = useChangePassword()
}
