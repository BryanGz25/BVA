import type { ReactNode } from 'react'
import BrowserWindow from '../ui/BrowserWindow'
import PreviewSite from '../clientSite/PreviewSite'
import { type PlanState } from '../../utils/modularPlan'
import { slugify } from '../../utils/blankPreview'
import { siteFromPlan } from '../../utils/siteModel'
import { modularPlan } from '../../content/es'

/**
 * La página pública del plan que se está armando: su marca y una sección por cada módulo activo
 * (citas, reservas, tienda, promociones, contacto y chat). Se puede usar como la usarían sus clientes.
 */
export default function PlanSitePreview({ state, logoUrl, sizeToggle }: { state: PlanState; logoUrl: string | null; sizeToggle?: ReactNode }) {
  const site = siteFromPlan(state)
  const name = site.draft.name
  return (
    <BrowserWindow url={`${slugify(name)}.com`} live={state.active.length > 0} label={modularPlan.view.siteLabel(name)} className="w-full" actions={sizeToggle}>
      <PreviewSite site={site} logoUrl={logoUrl} coverUrl={null} zone={null} stepLabel="" />
    </BrowserWindow>
  )
}
