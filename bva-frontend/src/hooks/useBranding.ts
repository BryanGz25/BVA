import { effect, signal } from '@angular/core'
import { updateBranding, type TenantInfo } from '../services/tenantPanelService'
import { brandingProblem } from '../utils/branding'
import { panel } from '../content/es'
import { useSubmit } from './useSubmit'

/** Marca de la empresa: color y logo. Al guardar, el panel usa los datos nuevos. */
export function useBranding(tenant: () => TenantInfo, onSaved: (tenant: TenantInfo) => void) {
  const color = signal('')
  const logoUrl = signal('')
  const { state, run, fail } = useSubmit()
  effect(() => {
    color.set(tenant().primaryColor)
    logoUrl.set(tenant().logoUrl ?? '')
  })

  const submit = async () => {
    const problem = brandingProblem(color(), logoUrl())
    if (problem) return fail(problem)
    await run(async () => {
      const branding = await updateBranding({ primaryColor: color(), logoUrl: logoUrl().trim() || null })
      onSaved({ ...tenant(), ...branding })
    }, panel.branding.saved)
  }

  return { color, logoUrl, submit, state }
}
