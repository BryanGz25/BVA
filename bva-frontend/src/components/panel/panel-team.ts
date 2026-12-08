import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { PanelState } from './panel-state'
import { TeamAddForm } from './team-add-form'
import { TeamMemberRow } from './team-member-row'
import { usePanelTeam } from '../../hooks/usePanelData'
import { creatableRoles } from '../../utils/tenantPanel'
import { account, panel } from '../../content/es'
import type { TenantRole, TenantUser } from '../../services/tenantPanelService'

/** Equipo de la empresa. Owner y admin lo gestionan; el auditor (viewer) lo ve en solo lectura. */
@Component({
  selector: 'bva-panel-team',
  imports: [AdminCard, PanelState, TeamAddForm, TeamMemberRow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-6' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      @if (roles().length === 0) {
        <p class="mb-4 rounded-md bg-subtle p-3 text-sm">{{ readOnly }}</p>
      }
      <!-- Al recargar tras un cambio, la lista se mantiene para no perder el mensaje de la fila. -->
      <bva-panel-state [loading]="team.users.loading() && !team.users.data()" [error]="team.users.error()" (retry)="team.users.reload()" />
      @if (team.users.data(); as users) {
        @if (!team.users.error()) {
          <ul class="m-0 grid list-none gap-2 p-0">
            @for (member of users; track member.id) {
              <li class="contents">
                <bva-team-member-row [member]="member" [role]="role()" [isSelf]="'' + member.id === '' + selfId()" (changed)="team.users.reload()" />
              </li>
            }
          </ul>
        }
      }
    </bva-admin-card>
    @if (roles().length > 0) {
      <bva-team-add-form [team]="team" [roles]="roles()" />
    }
  `,
})
export class PanelTeam {
  readonly role = input.required<TenantRole>()
  readonly selfId = input.required<TenantUser['id']>()
  protected readonly text = panel.team
  protected readonly readOnly = account.team.readOnly
  protected readonly team = usePanelTeam(() => true)
  protected readonly roles = computed(() => creatableRoles(this.role()))
}
