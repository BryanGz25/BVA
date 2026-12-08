import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { Button } from '../ui/button'
import type { TeamMemberForm } from '../../hooks/useTeamMember'
import { account } from '../../content/es'
import type { TenantUser } from '../../services/tenantPanelService'

const DANGER = 'border-error text-error hover:bg-error hover:text-white'

/** Enviar enlace de contraseña y desactivar (con confirmación en la propia página) o reactivar. */
@Component({
  selector: 'bva-team-member-actions',
  imports: [Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (form().confirming()) {
      <div role="alertdialog" [attr.aria-label]="text.disable" class="flex flex-wrap items-center gap-3 rounded-md bg-[rgba(196,35,31,0.06)] p-3">
        <p class="min-w-0 flex-[1_1_16rem]">{{ text.confirmDisable(member().fullName) }}</p>
        <bva-button variant="secondary" [disabled]="sending()" [className]="danger" (click)="form().setStatus('disabled')">{{ text.confirmYes }}</bva-button>
        <bva-button variant="ghost" (click)="form().confirming.set(false)">{{ text.cancel }}</bva-button>
      </div>
    } @else if (member().status !== 'active') {
      <bva-button variant="secondary" [disabled]="sending()" className="justify-self-start" (click)="form().setStatus('active')">{{ text.enable }}</bva-button>
    } @else {
      <div class="flex flex-wrap gap-3">
        <bva-button variant="secondary" [disabled]="sending()" (click)="form().sendReset()">{{ text.sendReset }}</bva-button>
        <bva-button variant="secondary" [disabled]="sending()" [className]="danger" (click)="form().confirming.set(true)">{{ text.disable }}</bva-button>
      </div>
    }
  `,
})
export class TeamMemberActions {
  readonly member = input.required<TenantUser>()
  readonly form = input.required<TeamMemberForm>()
  protected readonly text = account.team
  protected readonly danger = DANGER
  protected readonly sending = () => this.form().state().status === 'sending'
}
