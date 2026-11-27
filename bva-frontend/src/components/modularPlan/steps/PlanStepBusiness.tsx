import ChoiceTile from '../../ui/ChoiceTile'
import ShortcutCallout from '../../ui/ShortcutCallout'
import { modularPlan, wizard } from '../../../content/es'
import { PLAN_STEP_INDEX } from '../../../utils/modularPlan'
import type { ModularPlanApi } from '../../../hooks/useModularPlan'

type PlanStepBusinessProps = { api: ModularPlanApi }

/** Paso 1: tipo de negocio. Activa los módulos sugeridos para ese rubro. */
export default function PlanStepBusiness({ api }: PlanStepBusinessProps) {
  const { state, actions } = api
  return (
    <div className="flex flex-col gap-4">
      <div
        role="group"
        aria-label={modularPlan.steps[0].title}
        className="grid grid-cols-2 gap-3 max-[420px]:grid-cols-1"
      >
        {modularPlan.businesses.map((business) => (
          <ChoiceTile
            key={business.id}
            selected={state.business === business.id}
            onSelect={() => actions.chooseBusiness(business.id)}
            className="flex flex-col gap-1.5 p-4 pr-8"
          >
            <span className="font-semibold leading-snug">{business.label}</span>
            <span className="text-[0.8rem] leading-snug text-muted">{business.hint}</span>
          </ChoiceTile>
        ))}
      </div>
      {state.business && (
        <ShortcutCallout
          hint={wizard.shortcutModularHint}
          label={wizard.shortcutModular}
          onClick={() => actions.goTo(PLAN_STEP_INDEX.plan)}
        />
      )}
    </div>
  )
}
