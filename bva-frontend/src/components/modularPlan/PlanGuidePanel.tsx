import { useRef } from 'react'
import StepTrack from '../ui/StepTrack'
import WizardActions from '../ui/WizardActions'
import WizardFooter from '../ui/WizardFooter'
import TourOffer from '../tour/TourOffer'
import TourReplay from '../tour/TourReplay'
import GuidedTour from '../tour/GuidedTour'
import MonthlyTotal from './MonthlyTotal'
import PlanStepBusiness from './steps/PlanStepBusiness'
import PlanStepPack from './steps/PlanStepPack'
import PlanStepModules from './steps/PlanStepModules'
import PlanStepBrand from './steps/PlanStepBrand'
import PlanStepSummary from './steps/PlanStepSummary'
import { useFocusOnChange } from '../../hooks/useFocusOnChange'
import { useGuidedTour } from '../../hooks/useGuidedTour'
import { PLAN_LAST_STEP, canReachPlan } from '../../utils/modularPlan'
import { modularPlan, tour } from '../../content/es'
import type { ModularPlanApi } from '../../hooks/useModularPlan'
import type { LocalImage } from '../../hooks/useLocalImage'

const { steps, guide } = modularPlan

/**
 * Asistente del plan modular: progreso, paso actual, mensualidad siempre visible y una barra
 * fija con "Atrás" y "Siguiente".
 */
export default function PlanGuidePanel({ api, logo }: { api: ModularPlanApi; logo: LocalImage }) {
  const { state, stepId, actions, error, quote } = api
  const step = steps[state.step]
  const titleRef = useRef<HTMLHeadingElement>(null)
  useFocusOnChange(titleRef, state.step)
  const shownError = state.blocked ? error : null
  const guided = useGuidedTour(tour.modular, 'bva:tour:pagina-modular')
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
          canOpen={(i) => canReachPlan(i, state)}
          progressLabel={guide.progress(state.step + 1, steps.length)}
          navLabel={guide.stepsNav}
          aside={offer ? null : <TourReplay api={guided} compact />}
        />
      </div>

      <div key={step.id} className="flex flex-col gap-2 animate-[rise_420ms_var(--ease-brand)_both]">
        <h2 ref={titleRef} tabIndex={-1} className="scroll-mt-[calc(var(--spacing-header)+1rem)] text-[1.6rem] outline-none max-[1023px]:scroll-mt-[calc(var(--spacing-header)+40svh+1.5rem)]">
          {step.title}
        </h2>
        <p className="text-muted">{step.help}</p>
      </div>

      {state.business && stepId !== 'plan' && (
        <div data-tour="total">
          <MonthlyTotal quote={quote} count={state.active.length} />
        </div>
      )}

      <div data-tour="paso" key={`${step.id}-body`} className="animate-[fade-in_300ms_ease-out_both]">
        {stepId === 'negocio' && <PlanStepBusiness api={api} />}
        {stepId === 'plantilla' && <PlanStepPack api={api} />}
        {stepId === 'modulos' && <PlanStepModules api={api} />}
        {stepId === 'marca' && <PlanStepBrand api={api} logo={logo} />}
        {stepId === 'plan' && <PlanStepSummary api={api} />}
      </div>

      <p className="flex gap-2.5 rounded-md bg-mist p-3.5 text-[0.875rem] leading-snug text-muted">
        <span aria-hidden="true" className="text-blue">●</span>
        <span>{step.tip}</span>
      </p>

      <WizardFooter savedLabel={guide.saved} restartLabel={guide.restart} onRestart={actions.reset} tourTarget="guardado" />

      <WizardActions
        backLabel={guide.back}
        nextLabel={guide.next}
        onBack={actions.back}
        onNext={actions.next}
        canBack={state.step > 0}
        showNext={state.step < PLAN_LAST_STEP}
        error={shownError}
        errorId="plan-step-error"
        tourTarget="acciones"
      />
    </div>
  )
}
