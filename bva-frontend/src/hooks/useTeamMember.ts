import { useCallback, useState } from 'react'
import { sendTeamReset, updateTeamUser } from '../services/accountService'
import type { TenantRole, TenantUser, UserArea } from '../services/tenantPanelService'
import { account } from '../content/es'
import { useSubmit } from './useSubmit'

const { team: text, errors } = account

/** Edición de una persona del equipo: datos, enlace de contraseña y desactivación con confirmación. */
export function useTeamMember(member: TenantUser, isSelf: boolean, onChanged: () => void) {
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [fullName, setFullName] = useState(member.fullName)
  const [role, setRole] = useState<TenantRole>(member.role)
  const [area, setArea] = useState<UserArea | ''>(member.area ?? '')
  const { state, run, fail } = useSubmit()

  const apply = useCallback(
    async (action: () => Promise<unknown>, message: string) => {
      if (await run(action, message)) onChanged()
    },
    [run, onChanged],
  )

  const save = useCallback(async () => {
    if (fullName.trim().length < 2) return fail(errors.name)
    // El propio usuario no puede cambiar su rol: no se envía.
    const changes = { fullName: fullName.trim(), area: area || null, ...(isSelf ? {} : { role }) }
    await apply(() => updateTeamUser(member.id, changes), text.saved)
  }, [fullName, area, role, isSelf, member.id, apply, fail])

  const sendReset = useCallback(() => apply(() => sendTeamReset(member.id), text.resetSent(member.email)), [member, apply])

  const setStatus = useCallback(
    async (status: 'active' | 'disabled') => {
      setConfirming(false)
      const message = status === 'active' ? text.enabled(member.fullName) : text.disabled(member.fullName)
      await apply(() => updateTeamUser(member.id, { status }), message)
    },
    [member, apply],
  )

  const toggle = useCallback(() => {
    setConfirming(false)
    setOpen((current) => !current)
  }, [])

  return { open, toggle, confirming, setConfirming, fullName, setFullName, role, setRole, area, setArea, save, sendReset, setStatus, state }
}

export type TeamMemberForm = ReturnType<typeof useTeamMember>
