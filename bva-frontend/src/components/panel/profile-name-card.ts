import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { SubmitRow } from '../ui/submit-row'
import { TextInput } from '../ui/text-input'
import { useProfileName } from '../../hooks/useProfile'
import { account, panel } from '../../content/es'
import type { TenantUser } from '../../services/tenantPanelService'

/** Datos propios: correo y rol de solo lectura; el nombre se puede editar. */
@Component({
  selector: 'bva-profile-name-card',
  imports: [AdminCard, SubmitRow, TextInput],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <dl class="mb-4 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt class="text-dim">{{ text.email }}</dt>
          <dd class="m-0 font-semibold break-all">{{ user().email }}</dd>
        </div>
        <div>
          <dt class="text-dim">{{ text.role }}</dt>
          <dd class="m-0 font-semibold">{{ roles[user().role] }}</dd>
        </div>
      </dl>
      <form novalidate class="grid gap-4" (submit)="$event.preventDefault(); form.submit()">
        <bva-text-input id="profile-name" name="name" [label]="text.fullName" autocomplete="name" [maxlength]="120" [(value)]="form.fullName" />
        <bva-submit-row [state]="form.state()" [label]="text.save" [sendingLabel]="text.saving" />
      </form>
    </bva-admin-card>
  `,
})
export class ProfileNameCard {
  readonly user = input.required<TenantUser>()
  readonly saved = output<TenantUser>()
  protected readonly text = account.profile
  protected readonly roles = panel.roles
  protected readonly form = useProfileName(() => this.user(), (u) => this.saved.emit(u))
}
