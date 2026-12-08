import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { Button } from '../ui/button'
import { SelectInput } from '../ui/select-input'
import { TextInput } from '../ui/text-input'
import { TeamAreaSelect } from './team-area-select'
import { TeamMemberActions } from './team-member-actions'
import { creatableRoles } from '../../utils/tenantPanel'
import type { TeamMemberForm } from '../../hooks/useTeamMember'
import { account, panel } from '../../content/es'
import type { TenantRole, TenantUser } from '../../services/tenantPanelService'

/** Editar nombre, rol y área; abajo, las acciones sobre el acceso. */
@Component({
  selector: 'bva-team-member-editor',
  imports: [Button, SelectInput, TextInput, TeamAreaSelect, TeamMemberActions],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-4 border-t border-edge pt-3' },
  template: `
    <form novalidate class="grid gap-4 sm:grid-cols-3" (submit)="$event.preventDefault(); form().save()">
      <bva-text-input [id]="'member-name-' + member().id" name="fullName" [label]="text.name" autocomplete="off" [maxlength]="120" [(value)]="form().fullName" />
      <bva-select-input [id]="'member-role-' + member().id" [label]="text.role" [(value)]="$any(form().role)" [options]="roles()" [disabled]="isSelf()" />
      <bva-team-area-select [id]="'member-area-' + member().id" [value]="form().area()" (changed)="form().area.set($event)" />
      <bva-button type="submit" [disabled]="sending()" className="justify-self-start sm:col-span-3">{{ text.save }}</bva-button>
    </form>
    @if (isSelf()) {
      <p class="text-dim">{{ text.selfNote }}</p>
    } @else {
      <bva-team-member-actions [member]="member()" [form]="form()" />
    }
  `,
})
export class TeamMemberEditor {
  readonly member = input.required<TenantUser>()
  readonly role = input.required<TenantRole>()
  readonly isSelf = input.required<boolean>()
  readonly form = input.required<TeamMemberForm>()
  protected readonly text = account.team
  protected readonly roles = computed(() => creatableRoles(this.role()).map((value) => ({ value, label: panel.roles[value] })))
  protected readonly sending = () => this.form().state().status === 'sending'
}
