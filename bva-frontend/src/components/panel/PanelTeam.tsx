import AdminCard from '../admin/AdminCard'
import PanelState from './PanelState'
import TeamAddForm from './TeamAddForm'
import TeamMemberRow from './TeamMemberRow'
import { usePanelTeam } from '../../hooks/usePanelData'
import { creatableRoles } from '../../utils/tenantPanel'
import { account, panel } from '../../content/es'
import type { TenantRole, TenantUser } from '../../services/tenantPanelService'

const { team: text } = panel

/** Equipo de la empresa. Owner y admin lo gestionan; el auditor (viewer) lo ve en solo lectura. */
export default function PanelTeam({ role, selfId }: { role: TenantRole; selfId: TenantUser['id'] }) {
  const team = usePanelTeam(true)
  const { users } = team
  const roles = creatableRoles(role)
  return (
    <div className="grid gap-6">
      <AdminCard title={text.title} lead={text.lead}>
        {roles.length === 0 && <p className="mb-4 rounded-md bg-subtle p-3 text-sm">{account.team.readOnly}</p>}
        {/* Al recargar tras un cambio, la lista se mantiene para no perder el mensaje de la fila. */}
        <PanelState loading={users.loading && !users.data} error={users.error} empty={false} emptyText="" onRetry={users.reload} />
        {users.data && !users.error && (
          <ul className="m-0 grid list-none gap-2 p-0">
            {users.data.map((member) => (
              <TeamMemberRow key={member.id} member={member} role={role} isSelf={String(member.id) === String(selfId)} onChanged={users.reload} />
            ))}
          </ul>
        )}
      </AdminCard>

      {roles.length > 0 && <TeamAddForm team={team} roles={roles} />}
    </div>
  )
}
