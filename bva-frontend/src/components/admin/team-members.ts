import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminTable, Badge } from './admin-card'
import { BTN_LINE, INPUT, formatMoment } from './live-ui'
import type { useAdminTeam } from '../../hooks/useAdminTeam'
import type { AdminRole } from '../../services/authService'
import type { TeamMember } from '../../services/adminTeamService'
import { adminLive } from '../../content/es'

const { team: text } = adminLive

/** Tabla del equipo: rol, verificación en dos pasos, último ingreso y acciones (nunca sobre uno mismo). */
@Component({
  selector: 'bva-team-members',
  imports: [AdminTable, Badge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (without2fa() > 0) {
      <p role="note" class="mb-3 rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-sm">{{ text.no2faWarning(without2fa()) }}</p>
    }
    <bva-admin-table [paginate]="false" [head]="text.head" [rows]="members()">
      <ng-template let-m>
        @let self = isSelf(m);
        <td>
          <div class="flex flex-col">
            <span class="font-semibold">{{ m.fullName }} @if (self) {<span class="font-normal text-dim">{{ text.you }}</span>}</span>
            <span class="text-xs wrap-anywhere text-dim">{{ m.email }}</span>
          </div>
        </td>
        <td>
          @if (self) {
            {{ roleNames[m.adminRole] }}
          } @else {
            <select [attr.aria-label]="text.role(m.fullName)" [disabled]="api().busy()" (change)="api().setRole(m, $any($event.target).value)" [class]="input" [title]="roleHelp[m.adminRole]">
              @for (role of roles; track role) {
                <option [value]="role" [selected]="role === m.adminRole">{{ text.roles[role] }}</option>
              }
            </select>
          }
        </td>
        <td><bva-badge [label]="m.twoFactor ? text.on2fa : text.off2fa" /></td>
        <td>{{ m.lastLoginAt ? moment(m.lastLoginAt) : text.never }}</td>
        <td><bva-badge [label]="m.status === 'active' ? text.active : text.inactive" /></td>
        <td>
          @if (!self) {
            <div class="flex flex-wrap gap-2">
              <button type="button" [disabled]="api().busy()" (click)="api().setActive(m, m.status !== 'active')" [class]="line">
                {{ m.status === 'active' ? text.disable : text.enable }}
              </button>
              @if (m.twoFactor) {
                <button type="button" [disabled]="api().busy()" (click)="api().resetTwoFactor(m)" [class]="line">{{ text.reset }}</button>
              }
            </div>
          }
        </td>
      </ng-template>
    </bva-admin-table>
  `,
})
export class TeamMembers {
  readonly members = input.required<TeamMember[]>()
  readonly meId = input.required<string>()
  readonly api = input.required<ReturnType<typeof useAdminTeam>>()
  protected readonly text = text
  protected readonly roles = Object.keys(text.roles) as AdminRole[]
  protected readonly roleNames: Record<string, string> = text.roles
  protected readonly roleHelp: Record<string, string> = text.roleHelp
  protected readonly input = INPUT
  protected readonly line = BTN_LINE
  protected readonly moment = formatMoment
  protected readonly without2fa = computed(() => this.members().filter((m) => m.status === 'active' && !m.twoFactor).length)
  protected isSelf(m: TeamMember) {
    return String(m.id) === this.meId()
  }
}
