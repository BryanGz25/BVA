import { useRef } from 'react'
import StepTrack from '../ui/StepTrack'
import WizardActions from '../ui/WizardActions'
import WizardFooter from '../ui/WizardFooter'
import TourOffer from '../tour/TourOffer'
import TourReplay from '../tour/TourReplay'
import GuidedTour from '../tour/GuidedTour'
import IdeaStepBody from './IdeaStepBody'
import IdeaBrief from './IdeaBrief'
import { useCustomIdea } from '../../hooks/useCustomIdea'
import { useFocusOnChange } from '../../hooks/useFocusOnChange'
import { useGuidedTour } from '../../hooks/useGuidedTour'
import { IDEA_LAST_STEP, canReachIdea } from '../../utils/customIdea'
import { customIdea as text } from '../../content/es'

/**
 * Asistente «Construyamos su idea»: a la izquierda las cinco preguntas, a la derecha la hoja con
 * el resumen en vivo y la sugerencia del camino más simple. Mismo patrón que los otros asistentes.
 */
export default function IdeaBuilder() {
  const api = useCustomIdea()
  const { state, actions, error } = api
  const step = text.steps[state.step]
  const titleRef = useRef<HTMLHeadingElement>(null)
  useFocusOnChange(titleRef, state.step)
  const guided = useGuidedTour(text.tour, 'bva:tour:a-la-medida')
  const shownError = state.blocked ? error : null

  return (
    <div className="grid grid-cols-[minmax(340px,520px)_minmax(0,1fr)] items-start gap-8 max-[1023px]:grid-cols-1">
      <div className="flex flex-col gap-6 rounded-lg border border-line bg-white p-6 shadow-[0_24px_60px_-30px_rgba(10,10,11,0.25)] max-[520px]:p-5">
        <TourOffer api={guided} inlineReplay />
        <GuidedTour api={guided} />
        <div data-tour="pasos">
          <StepTrack
            steps={text.steps}
            step={state.step}
            reached={state.reached}
            onGoTo={actions.goTo}
            canOpen={(i) => canReachIdea(i, state)}
            progressLabel={text.guide.progress(state.step + 1, text.steps.length)}
            navLabel={text.guide.stepsNav}
          aside={guided.offerVisible ? null : <TourReplay api={guided} compact />}
          />
        </div>
        <div data-tour="paso" className="flex flex-col gap-6">
          <div key={step.id} className="flex flex-col gap-2 animate-[rise_420ms_var(--ease-brand)_both]">
            <h2 ref={titleRef} tabIndex={-1} className="scroll-mt-[calc(var(--spacing-header)+1rem)] text-[1.6rem] outline-none">
              {step.title}
            </h2>
            <p className="text-muted">{step.help}</p>
          </div>
          <div key={`${step.id}-body`} className="animate-[fade-in_300ms_ease-out_both]">
            <IdeaStepBody api={api} error={state.step === 1 ? shownError : null} />
          </div>
        </div>
        <p className="flex gap-2.5 rounded-md bg-mist p-3.5 text-[0.875rem] leading-snug text-muted">
          <span aria-hidden="true" className="text-blue">●</span>
          <span>{step.tip}</span>
        </p>
        <WizardFooter savedLabel={text.guide.saved} restartLabel={text.guide.restart} onRestart={actions.reset} tourTarget="guardado" />
        <WizardActions
          backLabel={text.guide.back}
          nextLabel={text.guide.next}
          onBack={actions.back}
          onNext={actions.next}
          canBack={state.step > 0}
          showNext={state.step < IDEA_LAST_STEP}
          error={shownError}
          errorId="idea-step-error"
          tourTarget="acciones"
        />
      </div>
      <div data-tour="vista" className="sticky top-[calc(var(--spacing-header)+1rem)] max-[1023px]:static">
        <IdeaBrief api={api} />
      </div>
    </div>
  )
}
