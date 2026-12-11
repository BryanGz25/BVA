import { effect, signal } from '@angular/core'
import { updateBranding, type TenantInfo } from '../services/tenantPanelService'
import { brandingProblem } from '../utils/branding'
import { panel } from '../content/es'
import { useSubmit } from './useSubmit'
import { toDecorMode, type DecorMode } from '../utils/seasons'

/** Marca de la empresa: color, logo y decoración de temporada. Al guardar, el panel usa los datos nuevos. */
export function useBranding(tenant: () => TenantInfo, onSaved: (tenant: TenantInfo) => void) {
  const color = signal('')
  const logoUrl = signal('')
  const decor = signal<DecorMode>('off')
  const { state, run, fail } = useSubmit()
  effect(() => {
    color.set(tenant().primaryColor)
    logoUrl.set(tenant().logoUrl ?? '')
    decor.set(toDecorMode(tenant().decor ?? 'off'))
  })

  const submit = async () => {
    const problem = brandingProblem(color(), logoUrl())
    if (problem) return fail(problem)
    await run(async () => {
      const branding = await updateBranding({ primaryColor: color(), logoUrl: logoUrl().trim() || null, decor: decor() })
      onSaved({ ...tenant(), ...branding })
    }, panel.branding.saved)
  }

  return { color, logoUrl, decor, submit, state }
}
