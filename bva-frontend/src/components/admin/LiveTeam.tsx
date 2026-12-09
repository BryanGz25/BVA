import AdminCard from './AdminCard'
import PanelState from '../panel/PanelState'
import TeamMembers from './TeamMembers'
import TeamMyAccount from './TeamMyAccount'
import TeamNewMember from './TeamNewMember'
import { Feedback } from './LiveUi'
import { useAdminTeam, useMyAdminAccount } from '../../hooks/useAdminTeam'
import { adminLive } from '../../content/es'

const { team: text } = adminLive

/** Equipo y mi cuenta: cada quien maneja su contraseña y sus 2 pasos; el dueño, además, al equipo. */
export default function LiveTeam() {
  const account = useMyAdminAccount()
  const me = account.me.data
  const isOwner = (me?.adminRole ?? 'owner') === 'owner'
  const t = useAdminTeam(Boolean(me) && isOwner)
  const members = t.team.data?.items ?? []
  return (
    <div className="grid gap-6">
      {!me ? (
        <PanelState loading={account.me.loading} error={account.me.error} empty={false} emptyText="" onRetry={account.me.reload} />
      ) : (
        <TeamMyAccount me={me} account={account} />
      )}
      {me && !isOwner && <p className="text-sm text-dim">{text.ownerOnly}</p>}
      {me && isOwner && (
        <AdminCard title={text.title} lead={text.lead}>
          <PanelState loading={t.team.loading && !t.team.data} error={t.team.error} empty={false} emptyText="" onRetry={t.team.reload} />
          {members.length > 0 && <TeamMembers members={members} meId={String(me.id)} api={t} />}
          <div className="mt-3"><Feedback state={t.state} /></div>
          <TeamNewMember busy={t.busy} onCreate={t.create} />
        </AdminCard>
      )}
    </div>
  )
}
