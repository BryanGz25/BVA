import { useCallback, useState } from 'react'
import { registerTenant, type RegisterReply, type Sector } from '../services/accountService'
import { companyProblem, registerProblem, slugify } from '../utils/account'
import { currentLegalVersions, forgetLegalVersions } from '../services/legalService'
import { useSubmit } from './useSubmit'

const EMPTY = {
  companyName: '',
  slug: '',
  sector: 'services' as Sector,
  fullName: '',
  email: '',
  password: '',
  terms: false,
  privacy: false,
  marketing: false,
}
export type RegisterFormValues = typeof EMPTY
/** 0 = la empresa (nombre, identificador, sector); 1 = el acceso del dueño y los acuerdos. */
export type RegisterStep = 0 | 1

/** Alta pública de una empresa en dos pasos. El identificador se propone a partir del nombre hasta que se edite. */
export function useRegisterForm() {
  const [values, setValues] = useState(EMPTY)
  const [slugEdited, setSlugEdited] = useState(false)
  const [step, setStep] = useState<RegisterStep>(0)
  const [created, setCreated] = useState<RegisterReply['tenant'] | null>(null)
  const { state, run, fail, clear } = useSubmit()

  const change = useCallback(
    <K extends keyof RegisterFormValues>(key: K, value: RegisterFormValues[K]) => {
      if (key === 'slug') setSlugEdited(true)
      setValues((current) => {
        const next = { ...current, [key]: value }
        if (key === 'companyName' && !slugEdited) next.slug = slugify(String(value))
        return next
      })
    },
    [slugEdited],
  )

  const next = useCallback(() => {
    const problem = companyProblem(values)
    if (problem) return fail(problem)
    clear()
    setStep(1)
  }, [values, fail, clear])

  const back = useCallback(() => {
    clear()
    setStep(0)
  }, [clear])

  const submit = useCallback(async () => {
    if (step === 0) return next()
    const problem = registerProblem(values)
    if (problem) return fail(problem)
    const { terms, privacy, marketing, ...data } = values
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
      setCreated(reply.tenant)
    })
  }, [step, next, values, run, fail])

  return { values, change, step, next, back, submit, state, created }
}

export type RegisterFormApi = ReturnType<typeof useRegisterForm>
