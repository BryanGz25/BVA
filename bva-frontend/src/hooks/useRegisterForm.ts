import { signal } from '@angular/core'
import { registerTenant, type RegisterReply, type Sector } from '../services/accountService'
import { companyProblem, registerProblem } from '../utils/account'
import { currentLegalVersions, forgetLegalVersions } from '../services/legalService'
import { useSubmit } from './useSubmit'

const EMPTY = {
  companyName: '',
  sector: 'services' as Sector,
  fullName: '',
  email: '',
  password: '',
  terms: false,
  privacy: false,
  marketing: false,
}
export type RegisterFormValues = typeof EMPTY
/** 0 = la empresa (nombre y sector); 1 = el acceso del dueño y los acuerdos. */
export type RegisterStep = 0 | 1

/** Alta pública de una empresa en dos pasos. Ya no se pide identificador: el servidor lo crea a partir del nombre. */
export function useRegisterForm() {
  const values = signal<RegisterFormValues>({ ...EMPTY })
  const step = signal<RegisterStep>(0)
  const created = signal<RegisterReply['tenant'] | null>(null)
  const { state, run, fail, clear } = useSubmit()

  const change = <K extends keyof RegisterFormValues>(key: K, value: RegisterFormValues[K]) => {
    values.update((current) => ({ ...current, [key]: value }))
  }

  const next = () => {
    const problem = companyProblem(values())
    if (problem) return fail(problem)
    clear()
    step.set(1)
  }

  const back = () => {
    clear()
    step.set(0)
  }

  const submit = async () => {
    if (step() === 0) return next()
    const problem = registerProblem(values())
    if (problem) return fail(problem)
    const { terms, privacy, marketing, ...data } = values()
    await run(async () => {
      const legal = await currentLegalVersions()
      const reply = await registerTenant({
        ...data,
        termsAccepted: terms,
        privacyAccepted: privacy,
        marketingAccepted: marketing,
        ...legal,
      }).catch((error: unknown) => {
        forgetLegalVersions(error)
        throw error
      })
      created.set(reply.tenant)
    })
  }

  return { values, change, step, next, back, submit, state, created }
}

export type RegisterFormApi = ReturnType<typeof useRegisterForm>
