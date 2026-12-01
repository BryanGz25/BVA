import Button from '../ui/Button'
import SelectInput from '../ui/SelectInput'
import TextInput from '../ui/TextInput'
import TeamAreaSelect from './TeamAreaSelect'
import TeamMemberActions from './TeamMemberActions'
import { creatableRoles } from '../../utils/tenantPanel'
import type { TeamMemberForm } from '../../hooks/useTeamMember'
import { account, panel } from '../../content/es'
import type { TenantRole, TenantUser } from '../../services/tenantPanelService'

const { team: text } = account

type Props = { member: TenantUser; role: TenantRole; isSelf: boolean; form: TeamMemberForm }

/** Editar nombre, rol y área; abajo, las acciones sobre el acceso. */
export default function TeamMemberEditor({ member, role, isSelf, form }: Props) {
  const roles = creatableRoles(role).map((value) => ({ value, label: panel.roles[value] }))
  const sending = form.state.status === 'sending'
  return (
    <div className="grid gap-4 border-t border-line pt-3">
      <form
        noValidate
        className="grid gap-4 sm:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault()
          void form.save()
        }}
      >
        <TextInput id={`member-name-${member.id}`} name="fullName" label={text.name} autoComplete="off" maxLength={120} value={form.fullName} onChange={(e) => form.setFullName(e.target.value)} />
        <SelectInput id={`member-role-${member.id}`} label={text.role} value={form.role} options={roles} onChange={form.setRole} disabled={isSelf} />
        <TeamAreaSelect id={`member-area-${member.id}`} value={form.area} onChange={form.setArea} />
        <Button type="submit" disabled={sending} className="justify-self-start sm:col-span-3">{text.save}</Button>
      </form>
      {isSelf ? <p className="text-muted">{text.selfNote}</p> : <TeamMemberActions member={member} form={form} />}
    </div>
  )
}
