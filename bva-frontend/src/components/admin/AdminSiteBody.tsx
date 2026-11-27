import type { CSSProperties } from 'react'
import BrowserWindow from '../ui/BrowserWindow'
import PreviewSite from '../clientSite/PreviewSite'
import PanelPreview from '../modularPlan/panel/PanelPreview'
import { admin } from '../../content/es'
import type { DemoTenant } from '../../config/adminDemo'
import { siteFromTenant, tenantPlanState } from '../../utils/adminBilling'
import { modularQuote } from '../../utils/pricing'
import { fontFamily, previewTheme, siteAddress } from '../../utils/blankPreview'
import { useModuleDemo } from '../../hooks/useModuleDemo'
import type { PreviewDevice, PreviewView } from '../../hooks/useSitePreviewControls'

type Props = { tenant: DemoTenant; view: PreviewView; device: PreviewDevice; className?: string }

/**
 * La página de la empresa tal como la ven sus clientes (o, en modulares, su panel), con los mismos
 * componentes del sitio y su propio diseño. En "celular" se muestra en el ancho de un teléfono.
 */
export default function AdminSiteBody({ tenant, view, device, className = '' }: Props) {
  const demo = useModuleDemo()
  const site = siteFromTenant(tenant)
  const theme = previewTheme(tenant.site.color)
  const vars = {
    '--pv-accent': theme.accent,
    '--pv-on-accent': theme.onAccent,
    '--pv-font': fontFamily(site.draft.font),
  } as CSSProperties
  const width = device === 'celular' ? 'w-[min(390px,100%)]' : 'w-full'

  if (view === 'panel' && tenant.kind === 'modular') {
    const state = tenantPlanState(tenant)
    return (
      <div
        style={vars}
        className={`mx-auto flex transition-[width] duration-[520ms] ${width} ${className}`}
      >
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

  return (
    <div style={vars} className={`flex flex-col ${className}`}>
      <BrowserWindow
        url={siteAddress(site.draft.name, tenant.kind === 'blanca' ? site.draft.plan : 'negocio')}
        label={admin.preview.label(tenant.name)}
        live={tenant.status !== 'Suspendida'}
        className={`transition-[width] duration-[520ms] ${width}`}
      >
        <PreviewSite
          key={`${tenant.id}-${tenant.modules.join()}-${site.draft.plan}`}
          site={site}
          logoUrl={null}
          coverUrl={null}
          zone={null}
          stepLabel=""
        />
      </BrowserWindow>
    </div>
  )
}
