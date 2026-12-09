import { Badge, Table } from './AdminCard'
import { BTN_LINE, INPUT, formatMoment } from './LiveUi'
import type { useAdminTeam } from '../../hooks/useAdminTeam'
import type { AdminRole } from '../../services/authService'
import type { TeamMember } from '../../services/adminTeamService'
import { adminLive } from '../../content/es'

const { team: text } = adminLive
const ROLES = Object.keys(text.roles) as AdminRole[]

type Props = { members: TeamMember[]; meId: string; api: ReturnType<typeof useAdminTeam> }

/** Tabla del equipo: rol, verificación en dos pasos, último ingreso y acciones (nunca sobre uno mismo). */
export default function TeamMembers({ members, meId, api: t }: Props) {
  const without2fa = members.filter((m) => m.status === 'active' && !m.twoFactor).length
  return (
    <>
      {without2fa > 0 && <p role="note" className="mb-3 rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-sm">{text.no2faWarning(without2fa)}</p>}
      <Table paginate={false}
        head={[...text.head]}
        rows={members.map((m) => {
          const self = String(m.id) === meId
          return [
            <div key="n" className="flex flex-col">
              <span className="font-semibold">{m.fullName} {self && <span className="font-normal text-dim">{text.you}</span>}</span>
              <span className="text-xs text-dim">{m.email}</span>
            </div>,
            self ? (
              text.roles[m.adminRole]
            ) : (
              <select key="r" aria-label={text.role(m.fullName)} value={m.adminRole} disabled={t.busy} onChange={(e) => void t.setRole(m, e.target.value as AdminRole)} className={INPUT} title={text.roleHelp[m.adminRole]}>
                {ROLES.map((role) => (
                  <option key={role} value={role}>{text.roles[role]}</option>
                ))}
              </select>
            ),
            <Badge key="2">{m.twoFactor ? text.on2fa : text.off2fa}</Badge>,
            m.lastLoginAt ? formatMoment(m.lastLoginAt) : text.never,
            <Badge key="s">{m.status === 'active' ? text.active : text.inactive}</Badge>,
            self ? '' : (
              <div key="a" className="flex flex-wrap gap-2">
                <button type="button" disabled={t.busy} onClick={() => void t.setActive(m, m.status !== 'active')} className={BTN_LINE}>
                  {m.status === 'active' ? text.disable : text.enable}
                </button>
                {m.twoFactor && (
                  <button type="button" disabled={t.busy} onClick={() => void t.resetTwoFactor(m)} className={BTN_LINE}>{text.reset}</button>
                )}
              </div>
            ),
          ]
        })}
      />
    </>
  )
}
