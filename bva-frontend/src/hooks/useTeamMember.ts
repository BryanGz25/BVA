import { effect, signal } from '@angular/core'
import { sendTeamReset, updateTeamUser } from '../services/accountService'
import type { TenantRole, TenantUser, UserArea } from '../services/tenantPanelService'
import { account } from '../content/es'
import { useSubmit } from './useSubmit'

const { team: text, errors } = account

/** Edición de una persona del equipo: datos, enlace de contraseña y desactivación con confirmación. */
export function useTeamMember(member: () => TenantUser, isSelf: () => boolean, onChanged: () => void) {
  const open = signal(false)
  const confirming = signal(false)
  const fullName = signal('')
  const role = signal<TenantRole>('agent')
  const area = signal<UserArea | ''>('')
  const { state, run, fail } = useSubmit()

  // Los campos parten de los datos de la persona (y se actualizan si la lista se recarga).
  effect(() => {
    const m = member()
    fullName.set(m.fullName)
    role.set(m.role)
    area.set(m.area ?? '')
  })

  const apply = async (action: () => Promise<unknown>, message: string) => {
    if (await run(action, message)) onChanged()
  }

  const save = async () => {
    if (fullName().trim().length < 2) return fail(errors.name)
    // El propio usuario no puede cambiar su rol: no se envía.
    const changes = { fullName: fullName().trim(), area: area() || null, ...(isSelf() ? {} : { role: role() }) }
    await apply(() => updateTeamUser(member().id, changes), text.saved)
  }

  const sendReset = () => apply(() => sendTeamReset(member().id), text.resetSent(member().email))

  const setStatus = async (status: 'active' | 'disabled') => {
    confirming.set(false)
    const message = status === 'active' ? text.enabled(member().fullName) : text.disabled(member().fullName)
    await apply(() => updateTeamUser(member().id, { status }), message)
  }

  const toggle = () => {
    confirming.set(false)
    open.update((current) => !current)
  }

  return { open, toggle, confirming, fullName, role, area, save, sendReset, setStatus, state }
}

export type TeamMemberForm = ReturnType<typeof useTeamMember>
