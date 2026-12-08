import { signal } from '@angular/core'
import { useAction } from './useResource'
import { createTenant, type ApiIndustry, type ApiTenant } from '../services/adminTenantService'
import { toSlug, validateTenantForm, type TenantFormErrors, type TenantFormValues } from '../utils/adminTenant'
import { adminLive } from '../content/es'

const EMPTY: TenantFormValues = { name: '', slug: '', industry: 'other', color: '#2F5BFF', ownerName: '', ownerEmail: '', ownerPassword: '' }

/** Alta real de una empresa. El identificador se propone a partir del nombre mientras no se edite a mano. */
export function useAdminNewTenant(onCreated: (tenant: ApiTenant) => void) {
  const values = signal<TenantFormValues>(EMPTY)
  const errors = signal<TenantFormErrors>({})
  const slugTouched = signal(false)
  const action = useAction(adminLive.saveError)

  const set = (key: keyof TenantFormValues, value: string) => {
    if (key === 'slug') slugTouched.set(true)
    values.update((v) => ({ ...v, [key]: value, ...(key === 'name' && !slugTouched() ? { slug: toSlug(value) } : {}) }))
    errors.update((e) => ({ ...e, [key]: undefined, owner: undefined }))
  }

  const submit = async (event?: Event) => {
    event?.preventDefault()
    const v = values()
    const found = validateTenantForm(v)
    errors.set(found)
    if (Object.keys(found).length > 0) return
    const owner = v.ownerEmail.trim() ? { email: v.ownerEmail.trim(), fullName: v.ownerName.trim(), password: v.ownerPassword } : undefined
    await action.run(async () => {
      const tenant = await createTenant({
        name: v.name.trim(),
        slug: v.slug,
        industry: v.industry as ApiIndustry,
        primaryColor: v.color,
        owner,
      })
      onCreated(tenant)
    })
  }

  return { values, errors, set, submit, state: action.state, busy: action.busy }
}
