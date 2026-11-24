import { useRef } from 'react'
import Button from '../ui/Button'
import StepTrack from '../ui/StepTrack'
import MonthlyTotal from './MonthlyTotal'
import PlanStepBusiness from './steps/PlanStepBusiness'
import PlanStepPack from './steps/PlanStepPack'
import PlanStepModules from './steps/PlanStepModules'
import PlanStepBrand from './steps/PlanStepBrand'
import PlanStepSummary from './steps/PlanStepSummary'
import { useFocusOnChange } from '../../hooks/useFocusOnChange'
import { PLAN_LAST_STEP } from '../../utils/modularPlan'
import { modularPlan } from '../../content/es'
import type { ModularPlanApi } from '../../hooks/useModularPlan'
import type { LocalImage } from '../../hooks/useLocalImage'

const { steps, guide } = modularPlan

/** Asistente del plan modular: progreso, paso actual, mensualidad siempre visible y navegación. */
export default function PlanGuidePanel({ api, logo }: { api: ModularPlanApi; logo: LocalImage }) {
  const { state, stepId, actions, error, quote } = api
  const step = steps[state.step]
  const titleRef = useRef<HTMLHeadingElement>(null)
  useFocusOnChange(titleRef, state.step)
  const shownError = state.blocked ? error : null

  return (
    <div className="flex flex-col gap-6 rounded-lg border border-line bg-white p-6 shadow-[0_24px_60px_-30px_rgba(10,10,11,0.25)] max-[520px]:p-5">
      <StepTrack
        steps={steps}
        step={state.step}
        reached={state.reached}
        onGoTo={actions.goTo}
        progressLabel={guide.progress(state.step + 1, steps.length)}
        navLabel={guide.stepsNav}
      />

      <div key={step.id} className="flex flex-col gap-2 animate-[rise_420ms_var(--ease-brand)_both]">
        <h2 ref={titleRef} tabIndex={-1} className="scroll-mt-[calc(var(--spacing-header)+1rem)] text-[1.6rem] outline-none max-[1023px]:scroll-mt-[calc(var(--spacing-header)+46svh+1.5rem)]">
          {step.title}
        </h2>
        <p className="text-muted">{step.help}</p>
      </div>

      {state.business && stepId !== 'plan' && <MonthlyTotal quote={quote} count={state.active.length} />}

      <div key={`${step.id}-body`} className="animate-[fade-in_300ms_ease-out_both]">
        {stepId === 'negocio' && <PlanStepBusiness api={api} />}
        {stepId === 'plantilla' && <PlanStepPack api={api} />}
        {stepId === 'modulos' && <PlanStepModules api={api} error={shownError} />}
        {stepId === 'marca' && <PlanStepBrand api={api} logo={logo} />}
        {stepId === 'plan' && <PlanStepSummary api={api} />}
      </div>

      <p className="flex gap-2.5 rounded-md bg-mist p-3.5 text-[0.875rem] leading-snug text-muted">
        <span aria-hidden="true" className="text-blue">●</span>
        <span>{step.tip}</span>
      </p>

      {state.step < PLAN_LAST_STEP && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <Button variant="ghost" onClick={actions.back} disabled={state.step === 0} className="disabled:invisible">
              ← {guide.back}
            </Button>
            <Button onClick={actions.next} aria-describedby={shownError ? 'plan-step-error' : undefined}>
              {guide.next} →
            </Button>
          </div>
          {shownError && stepId !== 'modulos' && (
            <p id="plan-step-error" role="alert" className="text-right text-[0.875rem] text-error">
              {shownError}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-[0.8rem] text-muted">
        <span>{guide.saved}</span>
        <button type="button" onClick={actions.reset} className="cursor-pointer font-semibold underline underline-offset-4 hover:text-ink">
          {guide.restart}
        </button>
      </div>
    </div>
  )
}
