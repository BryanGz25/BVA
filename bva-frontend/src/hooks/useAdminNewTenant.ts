import { useCallback, useState, type FormEvent } from 'react'
import { useAction } from './useResource'
import { createTenant, type ApiIndustry, type ApiTenant } from '../services/adminTenantService'
import { toSlug, validateTenantForm, type TenantFormErrors, type TenantFormValues } from '../utils/adminTenant'
import { adminLive } from '../content/es'

const EMPTY: TenantFormValues = { name: '', slug: '', industry: 'other', color: '#2F5BFF', ownerName: '', ownerEmail: '', ownerPassword: '' }

/** Alta real de una empresa. El identificador se propone a partir del nombre mientras no se edite a mano. */
export function useAdminNewTenant(onCreated: (tenant: ApiTenant) => void) {
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState<TenantFormErrors>({})
  const [slugTouched, setSlugTouched] = useState(false)
  const action = useAction(adminLive.saveError)

  const set = useCallback(
    (key: keyof TenantFormValues, value: string) => {
      if (key === 'slug') setSlugTouched(true)
      setValues((v) => ({ ...v, [key]: value, ...(key === 'name' && !slugTouched ? { slug: toSlug(value) } : {}) }))
      setErrors((e) => ({ ...e, [key]: undefined, owner: undefined }))
    },
    [slugTouched],
  )

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const found = validateTenantForm(values)
    setErrors(found)
    if (Object.keys(found).length > 0) return
    const owner = values.ownerEmail.trim()
      ? { email: values.ownerEmail.trim(), fullName: values.ownerName.trim(), password: values.ownerPassword }
      : undefined
    await action.run(async () => {
      const tenant = await createTenant({
        name: values.name.trim(),
        slug: values.slug,
        industry: values.industry as ApiIndustry,
        primaryColor: values.color,
        owner,
      })
      onCreated(tenant)
    })
  }

  return { values, errors, set, submit, state: action.state, busy: action.busy }
}
