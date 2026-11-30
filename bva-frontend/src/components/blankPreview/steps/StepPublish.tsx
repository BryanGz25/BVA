import Button from '../../ui/Button'
import BlankPlanPicker from '../../pricing/BlankPlanPicker'
import JourneySteps from '../../ui/JourneySteps'
import { blankPreview } from '../../../content/es'
import { siteAddress, type PublishState } from '../../../utils/blankPreview'
import type { StepProps } from './stepTypes'

type StepPublishProps = StepProps & {
  publishState: PublishState
  stage: number
  onPublish: () => void
  onWant: () => void
}

const { publish: text } = blankPreview

/** Paso 7: elige plan y forma de pago, publica la simulación y pasa a contacto con todo escrito. */
export default function StepPublish({
  draft,
  actions,
  publishState,
  stage,
  onPublish,
  onWant,
}: StepPublishProps) {
  if (publishState === 'done') {
    return (
      <div
        className="flex flex-col gap-5 rounded-md border border-[rgba(15,118,110,0.35)] bg-[rgba(15,118,110,0.06)] p-5 animate-[rise_520ms_var(--ease-brand)_both]"
        role="status"
      >
        <p className="font-display text-[1.35rem] font-bold">{text.doneTitle}</p>
        <p className="text-muted">{text.doneText}</p>
        <div className="flex flex-col gap-1">
          <span className="text-[0.75rem] font-semibold tracking-[0.12em] text-muted uppercase">
            {text.urlLabel}
          </span>
          <span className="font-semibold break-all text-success">
            {siteAddress(draft.name, draft.plan)}
          </span>
        </div>
        <div className="flex flex-col gap-3">
          <Button onClick={onWant} className="w-full">
            {text.want}
          </Button>
          <Button variant="secondary" onClick={actions.editAgain} className="w-full">
            {text.keepEditing}
          </Button>
        </div>
        <div className="rounded-md bg-white p-4">
          <JourneySteps compact />
        </div>
      </div>
    )
  }

  const publishing = publishState === 'publishing'
  return (
    <div className="flex flex-col gap-5">
      <BlankPlanPicker
        plan={draft.plan}
        billing={draft.billing}
        onPlan={actions.setPlan}
        onBilling={actions.setBilling}
      />
      <Button
        onClick={onPublish}
        disabled={publishing}
        className="w-full"
        aria-describedby="pv-publish-status"
      >
        {publishing ? text.stages[stage] : text.button}
      </Button>
      <div id="pv-publish-status" role="status" className="flex flex-col gap-2">
        {publishing && (
          <div className="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
            <div
              className="h-full rounded-full bg-blue transition-[width] duration-[900ms] ease-linear"
              style={{ width: `${((stage + 1) / text.stages.length) * 100}%` }}
            />
          </div>
        )}
        {publishing && <span className="sr-only">{text.stages[stage]}</span>}
      </div>
    </div>
  )
}
