import { useCallback, useState } from 'react'
import { useAction, useResource } from './useResource'
import { fetchAdminSession } from '../services/authService'
import {
  changeAdminPassword,
  createTeamMember,
  disableTwoFactor,
  enableTwoFactor,
  fetchTeam,
  resetTeamMemberTwoFactor,
  startTwoFactor,
  updateTeamMember,
  type NewTeamMember,
  type TeamMember,
} from '../services/adminTeamService'
import { adminLive } from '../content/es'

const text = adminLive.team

/** Equipo de BVA (solo el dueño lo ve): alta, rol, desactivar y quitar el segundo factor. */
export function useAdminTeam(enabled: boolean) {
  const fetcher = useCallback((signal: AbortSignal) => (enabled ? fetchTeam(signal) : Promise.resolve({ items: [] as TeamMember[] })), [enabled])
  const team = useResource(fetcher)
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
    setActive: (m: TeamMember, on: boolean) => done(() => updateTeamMember(m.id, { status: on ? 'active' : 'disabled' }), on ? text.enabled(m.fullName) : text.disabled(m.fullName)),
    resetTwoFactor: (m: TeamMember) => done(() => resetTeamMemberTwoFactor(m.id), text.reset2fa(m.fullName)),
  }
}

/** Mi cuenta: quién soy, segundo factor (generar llave, confirmar, apagar) y cambio de contraseña. */
export function useMyAdminAccount() {
  const me = useResource(fetchAdminSession)
  const action = useAction(adminLive.saveError)
  const [setup, setSetup] = useState<{ secret: string; uri: string } | null>(null)

  const begin = () =>
    action.run(async () => {
      setSetup(await startTwoFactor())
    }, text.mine.scan)
  const confirm = async (code: string) => {
    if (await action.run(() => enableTwoFactor(code), text.mine.on)) {
      setSetup(null)
      me.reload()
    }
  }
  const turnOff = async (code: string) => {
    if (await action.run(() => disableTwoFactor(code), text.mine.off)) me.reload()
  }
  const password = (current: string, next: string) => action.run(() => changeAdminPassword(current, next), text.mine.passwordChanged)
  return { me, setup, state: action.state, busy: action.busy, begin, confirm, turnOff, password }
}
