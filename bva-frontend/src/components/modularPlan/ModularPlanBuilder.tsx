import type { CSSProperties } from 'react'
import PlanGuidePanel from './PlanGuidePanel'
import PanelPreview from './panel/PanelPreview'
import PreviewSizeToggle from '../ui/PreviewSizeToggle'
import { useModularPlan } from '../../hooks/useModularPlan'
import { useModuleDemo } from '../../hooks/useModuleDemo'
import { useLocalImage } from '../../hooks/useLocalImage'
import { usePlanView, usePreviewSize } from '../../hooks/useWizardUi'
import PlanViewToggle from './PlanViewToggle'
import PlanSitePreview from './PlanSitePreview'
import { previewTheme } from '../../utils/blankPreview'

/**
 * Armado del plan modular: a la izquierda el asistente con la mensualidad, a la derecha el panel
 * de administración con la marca del cliente y solo los módulos activos, que se pueden probar.
 * En celular el panel va arriba, fijo, y se puede ampliar o reducir.
 */
export default function ModularPlanBuilder() {
  const api = useModularPlan()
  const demo = useModuleDemo()
  const logo = useLocalImage()
  const size = usePreviewSize()
  const planView = usePlanView()
  const { state, quote } = api
  const theme = previewTheme(state.color)
  const vars = { '--pv-accent': theme.accent, '--pv-on-accent': theme.onAccent } as CSSProperties
  const mobileHeight = size.large ? 'max-[1023px]:h-[72svh]' : 'max-[1023px]:h-[40svh]'

  return (
    <div
      style={vars}
      className="grid grid-cols-[minmax(340px,440px)_minmax(0,1fr)] items-start gap-8 max-[1023px]:flex max-[1023px]:flex-col max-[1023px]:gap-5"
    >
      <div className="max-[1023px]:order-2 max-[1023px]:w-full">
        <PlanGuidePanel api={api} logo={logo} />
      </div>
      <div
        data-tour="vista"
        className={`sticky top-[calc(var(--spacing-header)+1rem)] h-[calc(100svh-var(--spacing-header)-2rem)] min-h-[520px] transition-[height] duration-[520ms] ease-brand max-[1023px]:top-[calc(var(--spacing-header)+0.5rem)] max-[1023px]:z-30 max-[1023px]:order-1 max-[1023px]:min-h-[260px] max-[1023px]:w-full ${mobileHeight}`}
      >
        <div className="flex h-full min-h-0 flex-col gap-3">
          <PlanViewToggle view={planView.view} onChange={planView.setView} />
          {planView.view === 'pagina' ? (
            <PlanSitePreview state={state} logoUrl={logo.url} sizeToggle={<PreviewSizeToggle large={size.large} onToggle={size.toggle} />} />
          ) : (
            <PanelPreview
              state={state}
              quote={quote}
              logoUrl={logo.url}
              uses={demo.uses}
              onTry={demo.tryModule}
              onGoTo={api.actions.goTo}
              sizeToggle={<PreviewSizeToggle large={size.large} onToggle={size.toggle} />}
            />
          )}
        </div>
      </div>
    </div>
  )
}
