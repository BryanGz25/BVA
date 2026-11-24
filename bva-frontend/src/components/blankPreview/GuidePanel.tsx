import { useRef } from 'react'
import Button from '../ui/Button'
import StepTrack from '../ui/StepTrack'
import StepBody from './StepBody'
import { useFocusOnChange } from '../../hooks/useFocusOnChange'
import { LAST_STEP } from '../../utils/blankPreview'
import { blankPreview } from '../../content/es'
import type { BlankPreviewApi } from '../../hooks/useBlankPreview'
import type { useLogoUpload } from '../../hooks/useLogoUpload'

type GuidePanelProps = {
  api: BlankPreviewApi
  logo: ReturnType<typeof useLogoUpload>
}

const { steps, guide } = blankPreview

/**
 * Panel del asistente: progreso, instrucción del paso, controles y navegación.
 * Al cambiar de paso el foco va al título para que teclado y lector de pantalla lo sigan.
 */
export default function GuidePanel({ api, logo }: GuidePanelProps) {
  const { state, actions, error } = api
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

      <div key={`${step.id}-body`} className="animate-[fade-in_300ms_ease-out_both]">
        <StepBody api={api} logo={logo} error={shownError} />
      </div>

      <p className="flex gap-2.5 rounded-md bg-mist p-3.5 text-[0.875rem] leading-snug text-muted">
        <span aria-hidden="true" className="text-blue">●</span>
        <span>{step.tip}</span>
      </p>

      {state.step < LAST_STEP && (
        <div className="flex items-center justify-between gap-3">
          <Button variant="ghost" onClick={actions.back} disabled={state.step === 0} className="disabled:invisible">
            ← {guide.back}
          </Button>
          <Button onClick={actions.next} aria-describedby={shownError ? 'pv-step-error' : undefined}>
            {guide.next} →
          </Button>
        </div>
      )}
      {shownError && (
        <p id="pv-step-error" role="alert" className="-mt-3 text-right text-[0.875rem] text-error">
          {shownError}
        </p>
      )}
      {state.step === LAST_STEP && state.publish === 'idle' && (
        <Button variant="ghost" onClick={actions.back} className="self-start">
          ← {guide.back}
        </Button>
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
