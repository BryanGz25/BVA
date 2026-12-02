import { useRef } from 'react'
import StepTrack from '../ui/StepTrack'
import WizardActions from '../ui/WizardActions'
import WizardFooter from '../ui/WizardFooter'
import TourOffer from '../tour/TourOffer'
import TourReplay from '../tour/TourReplay'
import GuidedTour from '../tour/GuidedTour'
import StepBody from './StepBody'
import PlanPriceLine from './PlanPriceLine'
import { useFocusOnChange } from '../../hooks/useFocusOnChange'
import { useGuidedTour } from '../../hooks/useGuidedTour'
import { LAST_STEP, canReach } from '../../utils/blankPreview'
import { blankPreview, tour } from '../../content/es'
import type { BlankPreviewApi } from '../../hooks/useBlankPreview'
import type { PreviewImages } from './StepBody'

type GuidePanelProps = {
  api: BlankPreviewApi
  images: PreviewImages
}

const { steps, guide } = blankPreview

/**
 * Panel del asistente: progreso, instrucción del paso, controles y una barra fija con
 * "Atrás" y "Siguiente". Al cambiar de paso el foco va al título (teclado y lector de pantalla).
 */
export default function GuidePanel({ api, images }: GuidePanelProps) {
  const { state, actions, error } = api
  const step = steps[state.step]
  const titleRef = useRef<HTMLHeadingElement>(null)
  useFocusOnChange(titleRef, state.step)
  const shownError = state.blocked ? error : null
  const publishing = state.step === LAST_STEP && state.publish !== 'idle'
  const guided = useGuidedTour(tour.blank, 'bva:tour:pagina-blanca')
  // La invitación solo tiene sentido al empezar; después queda el botón pequeño «¿Cómo funciona?».
  const offer = guided.offerVisible && state.step === 0

  return (
    <div className="flex flex-col gap-6 rounded-lg border border-line bg-white p-6 shadow-[0_24px_60px_-30px_rgba(10,10,11,0.25)] max-[520px]:p-5">
      {offer && <TourOffer api={guided} inlineReplay />}
      <GuidedTour api={guided} />
      <div data-tour="pasos">
        <StepTrack
          steps={steps}
          step={state.step}
          reached={state.reached}
          onGoTo={actions.goTo}
          canOpen={(i) => canReach(i, state)}
          progressLabel={guide.progress(state.step + 1, steps.length)}
          navLabel={guide.stepsNav}
          aside={offer ? null : <TourReplay api={guided} compact />}
        />
      </div>
      {state.step < LAST_STEP && (
        <PlanPriceLine
          draft={state.draft}
          onSeePlans={canReach(LAST_STEP, state) ? () => actions.goTo(LAST_STEP) : undefined}
        />
      )}

      <div data-tour="paso" className="flex flex-col gap-6">
        <div
          key={step.id}
          className="flex flex-col gap-2 animate-[rise_420ms_var(--ease-brand)_both]"
        >
          <h2
            ref={titleRef}
            tabIndex={-1}
            className="scroll-mt-[calc(var(--spacing-header)+1rem)] text-[1.6rem] outline-none max-[1023px]:scroll-mt-[calc(var(--spacing-header)+40svh+1.5rem)]"
          >
            {step.title}
          </h2>
          <p className="text-muted">{step.help}</p>
        </div>

        <div key={`${step.id}-body`} className="animate-[fade-in_300ms_ease-out_both]">
          <StepBody api={api} images={images} error={shownError} />
        </div>
      </div>

      <p className="flex gap-2.5 rounded-md bg-mist p-3.5 text-[0.875rem] leading-snug text-muted">
        <span aria-hidden="true" className="text-blue">
          ●
        </span>
        <span>{step.tip}</span>
      </p>

      <WizardFooter
        savedLabel={guide.saved}
        restartLabel={guide.restart}
        onRestart={actions.reset}
        tourTarget="guardado"
      />

      {!publishing && (
        <WizardActions
          backLabel={guide.back}
          nextLabel={guide.next}
          onBack={actions.back}
          onNext={actions.next}
          canBack={state.step > 0}
          showNext={state.step < LAST_STEP}
          error={shownError}
          errorId="pv-step-error"
          tourTarget="acciones"
        />
      )}
    </div>
  )
}
