import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { TeamMemberEditor } from './team-member-editor'
import { StatusMessage } from '../ui/status-message'
import { useTeamMember } from '../../hooks/useTeamMember'
import { canManageMember } from '../../utils/tenantPanel'
import { account, panel } from '../../content/es'
import type { TenantRole, TenantUser } from '../../services/tenantPanelService'

const text = panel.team
const DATE = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short', year: 'numeric' })

/** Una persona del equipo, con su editor desplegable si quien mira puede gestionarla. */
@Component({
  selector: 'bva-team-member-row',
  imports: [TeamMemberEditor, StatusMessage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-2 rounded-md border border-edge p-3 text-sm' },
  template: `
    <div class="grid gap-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto] sm:items-center sm:gap-4">
      <span class="font-semibold wrap-break-word">
        {{ member().fullName }}
        @if (isSelf()) {
          <span class="ml-2 text-xs text-dim">({{ account.you }})</span>
        }
      </span>
      <span class="break-all text-dim">{{ member().email }}</span>
      <span class="justify-self-start rounded-full bg-subtle px-2.5 py-0.5 text-xs font-semibold">{{ roleLabel() }}</span>
      <span class="text-xs text-dim">{{ statusLabel() }}</span>
    </div>
    @if (manage()) {
      <button
        type="button"
        (click)="form.toggle()"
        [attr.aria-expanded]="form.open()"
        [attr.aria-label]="form.open() ? null : account.editLabel(member().fullName)"
        class="min-h-9 cursor-pointer justify-self-start rounded-md border border-edge px-3 font-semibold hover:border-fg"
      >{{ form.open() ? account.close : account.edit }}</button>
      @if (form.open()) {
        <bva-team-member-editor [member]="member()" [role]="role()" [isSelf]="isSelf()" [form]="form" />
      }
    }
    @if (form.state().message) {
      <bva-status-message [tone]="form.state().status === 'ok' ? 'ok' : 'error'">{{ form.state().message }}</bva-status-message>
    }
  `,
})
export class TeamMemberRow {
  readonly member = input.required<TenantUser>()
  readonly role = input.required<TenantRole>()
  readonly isSelf = input.required<boolean>()
  readonly changed = output<void>()
  protected readonly account = account.team
  protected readonly form = useTeamMember(() => this.member(), () => this.isSelf(), () => this.changed.emit())
  protected readonly manage = computed(() => canManageMember(this.role(), this.member().role))
  protected readonly roleLabel = computed(() => {
    const m = this.member()
    return panel.roles[m.role] + (m.area ? ` · ${account.team.areas[m.area]}` : '')
  })
  protected readonly statusLabel = computed(() => {
    const m = this.member()
    // El auditor no recibe la fecha del último ingreso: no se muestra «Nunca».
    const last = this.role() === 'viewer' ? null : m.lastLoginAt ? DATE.format(new Date(m.lastLoginAt)) : text.never
    return text.userStatus[m.status] + (last ? ` · ${last}` : '')
  })
}
