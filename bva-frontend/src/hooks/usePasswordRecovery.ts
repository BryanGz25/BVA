import { useCallback, useState } from 'react'
import { forgotPassword, resetPassword } from '../services/accountService'
import { isEmail, passwordProblem } from '../utils/account'
import { account } from '../content/es'
import { useSubmit } from './useSubmit'

/** Pedir el enlace de recuperación. La respuesta es igual exista o no la cuenta. */
export function useForgotPassword() {
  const [tenant, setTenant] = useState('')
  const [email, setEmail] = useState('')
  const { state, run, fail } = useSubmit()

  const submit = useCallback(async () => {
    if (!tenant.trim() || !email.trim()) return fail(account.errors.required)
    if (!isEmail(email)) return fail(account.errors.email)
    await run(() => forgotPassword(tenant.trim().toLowerCase(), email.trim()), account.forgot.sent)
  }, [tenant, email, run, fail])

  return { tenant, setTenant, email, setEmail, submit, state }
}

/** Elegir la contraseña nueva con el token del enlace. */
export function useResetPassword(token: string) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const { state, run, fail } = useSubmit()

  const submit = useCallback(async () => {
    const problem = passwordProblem(password, confirm)
    if (problem) return fail(problem)
    const ok = await run(() => resetPassword(token, password), account.reset.done)
    if (ok) {
      setPassword('')
      setConfirm('')
    }
  }, [token, password, confirm, run, fail])

  return { password, setPassword, confirm, setConfirm, submit, state }
}
