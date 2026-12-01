import { useCallback, useState } from 'react'
import { registerTenant, type RegisterReply, type Sector } from '../services/accountService'
import { registerProblem, slugify } from '../utils/account'
import { LEGAL } from '../config/legal'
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

/** Alta pública de una empresa. El identificador se propone a partir del nombre hasta que se edite. */
export function useRegisterForm() {
  const [values, setValues] = useState(EMPTY)
  const [slugEdited, setSlugEdited] = useState(false)
  const [created, setCreated] = useState<RegisterReply['tenant'] | null>(null)
  const { state, run, fail } = useSubmit()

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

  const submit = useCallback(async () => {
    const problem = registerProblem(values)
    if (problem) return fail(problem)
    const { terms, privacy, marketing, ...data } = values
    await run(async () => {
      const reply = await registerTenant({
        ...data,
        termsAccepted: terms,
        privacyAccepted: privacy,
        marketingAccepted: marketing,
        termsVersion: LEGAL.termsVersion,
        privacyVersion: LEGAL.privacyVersion,
      })
      setCreated(reply.tenant)
    })
  }, [values, run, fail])

  return { values, change, submit, state, created }
}
