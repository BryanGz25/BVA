import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core'
import { AdminCard, Badge } from './admin-card'
import { BTN_LINE, Feedback, InputField } from './live-ui'
import type { useMyAdminAccount } from '../../hooks/useAdminTeam'
import type { AdminProfile } from '../../services/authService'
import { adminLive } from '../../content/es'

const { team } = adminLive

/** Mi cuenta: estado de la verificación en dos pasos (obligatoria) y cambio de contraseña. */
@Component({
  selector: 'bva-team-my-account',
  imports: [AdminCard, Badge, Feedback, InputField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @let on = Boolean(me().twoFactor ?? me().mfaEnabled);
    <bva-admin-card [title]="text.title" [lead]="me().fullName + ' · ' + me().email + ' · ' + text.lead(roles[me().adminRole ?? 'owner'])">
      <div class="grid gap-6 lg:grid-cols-2">
        <section class="grid content-start gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <h3 class="m-0 text-sm font-semibold">{{ text.twoFactor }}</h3>
            <bva-badge [label]="on ? team.on2fa : team.off2fa" />
          </div>
          <p class="m-0 text-sm text-dim">{{ text.twoFactorLead }}</p>
          <p class="m-0 text-sm">{{ text.mandatory }}</p>
        </section>
        <form novalidate (submit)="$event.preventDefault(); changePassword()" class="grid content-start gap-3">
          <h3 class="m-0 text-sm font-semibold">{{ text.password }}</h3>
          <bva-input-field [label]="text.current" type="password" [value]="current()" (changed)="current.set($event)" />
          <bva-input-field [label]="text.next" type="password" [value]="next()" (changed)="next.set($event)" />
          <button type="submit" [disabled]="account().busy()" [class]="line + ' w-fit'">{{ text.save }}</button>
        </form>
      </div>
      <div class="mt-4"><bva-feedback [state]="account().state()" /></div>
    </bva-admin-card>
  `,
})
export class TeamMyAccount {
  readonly me = input.required<AdminProfile>()
  readonly account = input.required<ReturnType<typeof useMyAdminAccount>>()
  protected readonly team = team
  protected readonly text = team.mine
  protected readonly roles = team.roles
  protected readonly line = BTN_LINE
  protected readonly Boolean = Boolean
  protected readonly current = signal('')
  protected readonly next = signal('')
  protected async changePassword() {
    if (await this.account().password(this.current(), this.next())) {
      this.current.set('')
      this.next.set('')
    }
  }
}
