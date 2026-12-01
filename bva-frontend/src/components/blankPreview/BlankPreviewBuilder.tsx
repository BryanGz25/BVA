import type { CSSProperties } from 'react'
import GuidePanel from './GuidePanel'
import PreviewFrame from './PreviewFrame'
import PreviewSizeToggle from '../ui/PreviewSizeToggle'
import { useBlankPreview } from '../../hooks/useBlankPreview'
import { useLocalImage } from '../../hooks/useLocalImage'
import { usePreviewSize } from '../../hooks/useWizardUi'
import { ZONE_STEP, fontFamily, previewTheme } from '../../utils/blankPreview'

/**
 * Editor guiado de la página blanca: a la izquierda el asistente paso a paso, a la derecha
 * la página de ejemplo en vivo, donde cada parte se puede tocar para editarla. En celular la
 * vista previa va arriba, fija, y se puede ampliar o reducir.
 */
export default function BlankPreviewBuilder() {
  const logo = useLocalImage()
  const cover = useLocalImage()
  const size = usePreviewSize()
  const api = useBlankPreview({ coverUrl: cover.url })
  const { state, stepId, actions } = api
  const { draft } = state
  const theme = previewTheme(draft.color)
  const vars = {
    '--pv-accent': theme.accent,
    '--pv-on-accent': theme.onAccent,
    '--pv-font': fontFamily(draft.font),
  } as CSSProperties
  const mobileHeight = size.large ? 'max-[1023px]:h-[72svh]' : 'max-[1023px]:h-[40svh]'

  return (
    <div
      style={vars}
      className="grid grid-cols-[minmax(340px,420px)_minmax(0,1fr)] items-start gap-8 max-[1023px]:flex max-[1023px]:flex-col max-[1023px]:gap-5"
    >
      <div className="max-[1023px]:order-2 max-[1023px]:w-full">
        <GuidePanel api={api} images={{ logo, cover }} />
      </div>
      <div
        data-tour="vista"
        className={`sticky top-[calc(var(--spacing-header)+1rem)] h-[calc(100svh-var(--spacing-header)-2rem)] min-h-[520px] transition-[height] duration-[520ms] ease-brand max-[1023px]:top-[calc(var(--spacing-header)+0.5rem)] max-[1023px]:z-30 max-[1023px]:order-1 max-[1023px]:min-h-[260px] max-[1023px]:w-full ${mobileHeight}`}
      >
        <PreviewFrame
          draft={draft}
          logoUrl={logo.url}
          coverUrl={cover.url}
          stepId={stepId}
          device={state.device}
          onDevice={actions.setDevice}
          publish={state.publish}
          stage={state.stage}
          onEditZone={(zone) => {
            if (size.large) size.toggle()
            actions.goTo(ZONE_STEP[zone])
          }}
          sizeToggle={<PreviewSizeToggle large={size.large} onToggle={size.toggle} />}
        />
      </div>
    </div>
  )
}
