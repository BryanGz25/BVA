import { useCallback, useState } from 'react'
import { updateBranding, type TenantInfo } from '../services/tenantPanelService'
import { brandingProblem } from '../utils/branding'
import { panel } from '../content/es'
import { useSubmit } from './useSubmit'

/** Marca de la empresa: color y logo. Al guardar, el panel usa los datos nuevos. */
export function useBranding(tenant: TenantInfo, onSaved: (tenant: TenantInfo) => void) {
  const [color, setColor] = useState(tenant.primaryColor)
  const [logoUrl, setLogoUrl] = useState(tenant.logoUrl ?? '')
  const { state, run, fail } = useSubmit()

  const submit = useCallback(async () => {
    const problem = brandingProblem(color, logoUrl)
    if (problem) return fail(problem)
    await run(async () => {
      const branding = await updateBranding({ primaryColor: color, logoUrl: logoUrl.trim() || null })
      onSaved({ ...tenant, ...branding })
    }, panel.branding.saved)
  }, [color, logoUrl, tenant, onSaved, run, fail])

  return { color, setColor, logoUrl, setLogoUrl, submit, state }
}
