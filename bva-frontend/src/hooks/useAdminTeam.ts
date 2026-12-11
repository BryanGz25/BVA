import { useAction, useResource } from './useResource'
import { fetchAdminSession } from '../services/authService'
import {
  changeAdminPassword,
  createTeamMember,
  fetchTeam,
  resetTeamMemberTwoFactor,
  updateTeamMember,
  type NewTeamMember,
  type TeamMember,
} from '../services/adminTeamService'
import { adminLive } from '../content/es'

const text = adminLive.team

/** Equipo de BVA (solo el dueño lo ve): alta, rol, desactivar y quitar la app autenticadora. */
export function useAdminTeam(enabled: () => boolean) {
  const team = useResource((abort) => (enabled() ? fetchTeam(abort) : Promise.resolve({ items: [] as TeamMember[] })))
  const action = useAction(adminLive.saveError)
  const done = async (work: () => Promise<unknown>, message: string) => {
    const ok = await action.run(work, message)
    if (ok) team.reload()
    return ok
  }
  return {
    team,
    state: action.state,
    busy: action.busy,
    create: (input: NewTeamMember) => done(() => createTeamMember(input), text.created(input.fullName)),
    setRole: (m: TeamMember, adminRole: TeamMember['adminRole']) => done(() => updateTeamMember(m.id, { adminRole }), text.roleChanged(m.fullName)),
    setActive: (m: TeamMember, on: boolean) =>
      done(() => updateTeamMember(m.id, { status: on ? 'active' : 'disabled' }), on ? text.enabled(m.fullName) : text.disabled(m.fullName)),
    resetTwoFactor: (m: TeamMember) => done(() => resetTeamMemberTwoFactor(m.id), text.reset2fa(m.fullName)),
  }
}

/** Mi cuenta: quién soy y cambio de contraseña. La app autenticadora se configura al ingresar. */
export function useMyAdminAccount() {
  const me = useResource(fetchAdminSession)
  const action = useAction(adminLive.saveError)
  const password = (current: string, next: string) => action.run(() => changeAdminPassword(current, next), text.mine.passwordChanged)
  return { me, state: action.state, busy: action.busy, password }
}
