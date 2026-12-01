import { useCallback, useState } from 'react'
import { changePassword, fetchMyConsents, updateProfile, type ConsentView } from '../services/accountService'
import type { TenantUser } from '../services/tenantPanelService'
import { passwordProblem } from '../utils/account'
import { account } from '../content/es'
import { useSubmit } from './useSubmit'
import { useResource } from './usePanelData'

const { errors, profile } = account

/** Editar el nombre propio; avisa al panel para que el encabezado se actualice. */
export function useProfileName(user: TenantUser, onSaved: (user: TenantUser) => void) {
  const [fullName, setFullName] = useState(user.fullName)
  const { state, run, fail } = useSubmit()

  const submit = useCallback(async () => {
    if (fullName.trim().length < 2) return fail(errors.name)
    await run(async () => onSaved(await updateProfile(fullName.trim())), profile.saved)
  }, [fullName, onSaved, run, fail])

  return { fullName, setFullName, submit, state }
}

const EMPTY = { current: '', next: '', confirm: '' }

/** Cambiar la propia contraseña con la actual. */
export function useChangePassword() {
  const [values, setValues] = useState(EMPTY)
  const { state, run, fail } = useSubmit()
  const change = useCallback((key: keyof typeof EMPTY, value: string) => setValues((v) => ({ ...v, [key]: value })), [])

  const submit = useCallback(async () => {
    if (!values.current) return fail(errors.required)
    const problem = passwordProblem(values.next, values.confirm)
    if (problem) return fail(problem)
    const ok = await run(() => changePassword(values.current, values.next), profile.changed)
    if (ok) setValues(EMPTY)
  }, [values, run, fail])

  return { values, change, submit, state }
}

export const useMyConsents = () => useResource<ConsentView[]>(fetchMyConsents)
