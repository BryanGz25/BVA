import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { AdminCard } from './admin-card'
import { PanelState } from '../panel/panel-state'
import { TeamMembers } from './team-members'
import { TeamMyAccount } from './team-my-account'
import { TeamNewMember } from './team-new-member'
import { Feedback } from './live-ui'
import { useAdminTeam, useMyAdminAccount } from '../../hooks/useAdminTeam'
import { adminLive } from '../../content/es'

/** Equipo y mi cuenta: cada quien maneja su contraseña; el dueño, además, al equipo. */
@Component({
  selector: 'bva-live-team',
  imports: [AdminCard, PanelState, TeamMembers, TeamMyAccount, TeamNewMember, Feedback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-6' },
  template: `
    @if (account.me.data(); as me) {
      <bva-team-my-account [me]="me" [account]="account" />
      @if (isOwner()) {
        <bva-admin-card [title]="text.title" [lead]="text.lead">
          <bva-panel-state [loading]="t.team.loading() && !t.team.data()" [error]="t.team.error()" (retry)="t.team.reload()" />
          @if (members().length > 0) {
            <bva-team-members [members]="members()" [meId]="meId()" [api]="t" />
          }
          <div class="mt-3"><bva-feedback [state]="t.state()" /></div>
          <bva-team-new-member [busy]="t.busy()" [create]="t.create" />
        </bva-admin-card>
      } @else {
        <p class="text-sm text-dim">{{ text.ownerOnly }}</p>
      }
    } @else {
      <bva-panel-state [loading]="account.me.loading()" [error]="account.me.error()" (retry)="account.me.reload()" />
    }
  `,
})
export class LiveTeam {
  protected readonly text = adminLive.team
  protected readonly account = useMyAdminAccount()
  protected readonly isOwner = computed(() => (this.account.me.data()?.adminRole ?? 'owner') === 'owner')
  protected readonly t = useAdminTeam(() => Boolean(this.account.me.data()) && this.isOwner())
  protected readonly members = computed(() => this.t.team.data()?.items ?? [])
  protected readonly meId = computed(() => String(this.account.me.data()?.id ?? ''))
}
