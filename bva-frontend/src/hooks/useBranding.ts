import { useCallback, useState } from 'react'
import { updateBranding, type TenantInfo } from '../services/tenantPanelService'
import { brandingProblem } from '../utils/branding'
import { panel } from '../content/es'
import { useSubmit } from './useSubmit'
import { toDecorMode, type DecorMode } from '../utils/seasons'

/** Marca de la empresa: color, logo y decoración de temporada. Al guardar, el panel usa los datos nuevos. */
export function useBranding(tenant: TenantInfo, onSaved: (tenant: TenantInfo) => void) {
  const [color, setColor] = useState(tenant.primaryColor)
  const [logoUrl, setLogoUrl] = useState(tenant.logoUrl ?? '')
  const [decor, setDecor] = useState<DecorMode>(toDecorMode(tenant.decor ?? 'off'))
  const { state, run, fail } = useSubmit()

  const submit = useCallback(async () => {
    const problem = brandingProblem(color, logoUrl)
    if (problem) return fail(problem)
    await run(async () => {
      const branding = await updateBranding({ primaryColor: color, logoUrl: logoUrl.trim() || null, decor })
      onSaved({ ...tenant, ...branding })
    }, panel.branding.saved)
  }, [color, logoUrl, decor, tenant, onSaved, run, fail])

  return { color, setColor, logoUrl, setLogoUrl, decor, setDecor, submit, state }
}
