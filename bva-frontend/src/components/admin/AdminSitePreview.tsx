import type { CSSProperties } from 'react'
import BrowserWindow from '../ui/BrowserWindow'
import PreviewSite from '../blankPreview/site/PreviewSite'
import PanelPreview from '../modularPlan/panel/PanelPreview'
import type { DemoTenant } from '../../config/adminDemo'
import { tenantDraft, tenantPlanState } from '../../utils/adminBilling'
import { modularQuote } from '../../utils/pricing'
import { useModuleDemo } from '../../hooks/useModuleDemo'
import { fontFamily, previewTheme, siteAddress } from '../../utils/blankPreview'

/**
 * Vista de la página de una empresa, con los mismos componentes que ve el cliente: la página
 * blanca tal como la publica, o el panel modular con solo sus módulos activos.
 */
export default function AdminSitePreview({ tenant }: { tenant: DemoTenant }) {
  const demo = useModuleDemo()
  const theme = previewTheme(tenant.site.color)
  const vars = { '--pv-accent': theme.accent, '--pv-on-accent': theme.onAccent } as CSSProperties

  if (tenant.kind === 'modular') {
    const state = tenantPlanState(tenant)
    return (
      <div style={vars} className="h-[30rem]">
        <PanelPreview
          state={state}
          quote={modularQuote(state.active, tenant.billing)}
          logoUrl={null}
          uses={demo.uses}
          onTry={demo.tryModule}
        />
      </div>
    )
  }

  const draft = tenantDraft(tenant)
  return (
    <div
      style={{ ...vars, '--pv-font': fontFamily(draft.font) } as CSSProperties}
      className="flex h-[30rem]"
    >
      <BrowserWindow
        url={siteAddress(draft.name, draft.plan)}
        label={`Página de ${tenant.name}`}
        live={tenant.status !== 'Suspendida'}
        className="w-full"
      >
        <PreviewSite draft={draft} logoUrl={null} coverUrl={null} zone={null} stepLabel="" />
      </BrowserWindow>
    </div>
  )
}
