import ChoiceTile from '../../ui/ChoiceTile'
import { modularPlan } from '../../../content/es'
import type { ModularPlanApi } from '../../../hooks/useModularPlan'

type PlanStepBusinessProps = { api: ModularPlanApi }

/** Paso 1: tipo de negocio. Activa los módulos sugeridos para ese rubro. */
export default function PlanStepBusiness({ api }: PlanStepBusinessProps) {
  const { state, actions } = api
  return (
    <div role="group" aria-label={modularPlan.steps[0].title} className="grid grid-cols-2 gap-3 max-[420px]:grid-cols-1">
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
  )
}
