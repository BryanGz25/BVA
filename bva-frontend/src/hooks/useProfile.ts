import { effect, signal } from '@angular/core'
import { changePassword, fetchMyConsents, updateProfile, type ConsentView } from '../services/accountService'
import type { TenantUser } from '../services/tenantPanelService'
import { passwordProblem } from '../utils/account'
import { account } from '../content/es'
import { useSubmit } from './useSubmit'
import { usePanelResource } from './usePanelData'

const { errors, profile } = account

/** Editar el nombre propio; avisa al panel para que el encabezado se actualice. */
export function useProfileName(user: () => TenantUser, onSaved: (user: TenantUser) => void) {
  const fullName = signal('')
  const { state, run, fail } = useSubmit()
  effect(() => fullName.set(user().fullName))

  const submit = async () => {
    if (fullName().trim().length < 2) return fail(errors.name)
    await run(async () => onSaved(await updateProfile(fullName().trim())), profile.saved)
  }

  return { fullName, submit, state }
}

const EMPTY = { current: '', next: '', confirm: '' }

/** Cambiar la propia contraseña con la actual. */
export function useChangePassword() {
  const values = signal({ ...EMPTY })
  const { state, run, fail } = useSubmit()
  const change = (key: keyof typeof EMPTY, value: string) => values.update((v) => ({ ...v, [key]: value }))

  const submit = async () => {
    const v = values()
    if (!v.current) return fail(errors.required)
    const problem = passwordProblem(v.next, v.confirm)
    if (problem) return fail(problem)
    const ok = await run(() => changePassword(v.current, v.next), profile.changed)
    if (ok) values.set({ ...EMPTY })
  }

  return { values, change, submit, state }
}

export const useMyConsents = () => usePanelResource<ConsentView[]>(fetchMyConsents)
