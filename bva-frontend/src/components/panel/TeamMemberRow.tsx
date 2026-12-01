import TeamMemberEditor from './TeamMemberEditor'
import StatusMessage from '../ui/StatusMessage'
import { useTeamMember } from '../../hooks/useTeamMember'
import { canManageMember } from '../../utils/tenantPanel'
import { account, panel } from '../../content/es'
import type { TenantRole, TenantUser } from '../../services/tenantPanelService'

const { team: text } = panel
const DATE = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short', year: 'numeric' })

type Props = { member: TenantUser; role: TenantRole; isSelf: boolean; onChanged: () => void }

/** Una persona del equipo, con su editor desplegable si quien mira puede gestionarla. */
export default function TeamMemberRow({ member, role, isSelf, onChanged }: Props) {
  const form = useTeamMember(member, isSelf, onChanged)
  const manage = canManageMember(role, member.role)
  // El auditor no recibe la fecha del último ingreso: no se muestra «Nunca».
  const last = role === 'viewer' ? null : member.lastLoginAt ? DATE.format(new Date(member.lastLoginAt)) : text.never
  const { status, message } = form.state
  return (
    <li className="grid gap-2 rounded-md border border-line p-3 text-sm">
      <div className="grid gap-1 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-center sm:gap-4">
        <span className="font-semibold break-words">
          {member.fullName}
          {isSelf && <span className="ml-2 text-xs text-muted">({account.team.you})</span>}
        </span>
        <span className="break-all text-muted">{member.email}</span>
        <span className="justify-self-start rounded-full bg-mist px-2.5 py-0.5 text-xs font-semibold">
          {panel.roles[member.role]}
          {member.area ? ` · ${account.team.areas[member.area]}` : ''}
        </span>
        <span className="text-xs text-muted">
          {text.userStatus[member.status]}
          {last ? ` · ${last}` : ''}
        </span>
      </div>
      {manage && (
        <button
          type="button"
          onClick={form.toggle}
          aria-expanded={form.open}
          aria-label={form.open ? undefined : account.team.editLabel(member.fullName)}
          className="min-h-9 cursor-pointer justify-self-start rounded-md border border-line px-3 font-semibold hover:border-ink"
        >
          {form.open ? account.team.close : account.team.edit}
        </button>
      )}
      {manage && form.open && <TeamMemberEditor member={member} role={role} isSelf={isSelf} form={form} />}
      {message && <StatusMessage tone={status === 'ok' ? 'ok' : 'error'}>{message}</StatusMessage>}
    </li>
  )
}
