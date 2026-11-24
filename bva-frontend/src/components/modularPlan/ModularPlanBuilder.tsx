import type { CSSProperties } from 'react'
import PlanGuidePanel from './PlanGuidePanel'
import PanelPreview from './panel/PanelPreview'
import { useModularPlan } from '../../hooks/useModularPlan'
import { useModuleDemo } from '../../hooks/useModuleDemo'
import { useLocalImage } from '../../hooks/useLocalImage'
import { previewTheme } from '../../utils/blankPreview'

/**
 * Armado del plan modular: a la izquierda el asistente con la mensualidad, a la derecha el panel
 * de administración con la marca del cliente y solo los módulos activos, que se pueden probar.
 * En celular el panel va arriba, fijo.
 */
export default function ModularPlanBuilder() {
  const api = useModularPlan()
  const demo = useModuleDemo()
  const logo = useLocalImage()
  const { state, quote } = api
  const theme = previewTheme(state.color)
  const vars = { '--pv-accent': theme.accent, '--pv-on-accent': theme.onAccent } as CSSProperties

  return (
    <div
      style={vars}
      className="grid grid-cols-[minmax(340px,440px)_minmax(0,1fr)] items-start gap-8 max-[1023px]:flex max-[1023px]:flex-col max-[1023px]:gap-5"
    >
      <div className="max-[1023px]:order-2 max-[1023px]:w-full">
        <PlanGuidePanel api={api} logo={logo} />
      </div>
      <div className="sticky top-[calc(var(--spacing-header)+1rem)] h-[calc(100svh-var(--spacing-header)-2rem)] min-h-[520px] max-[1023px]:top-[calc(var(--spacing-header)+0.5rem)] max-[1023px]:z-10 max-[1023px]:order-1 max-[1023px]:h-[46svh] max-[1023px]:min-h-[300px] max-[1023px]:w-full">
        <PanelPreview state={state} quote={quote} logoUrl={logo.url} uses={demo.uses} onTry={demo.tryModule} />
      </div>
    </div>
  )
}
