import ModuleSwitch from '../ModuleSwitch'
import { modularPlan, type PlanModule } from '../../../content/es'
import { suggestedFor } from '../../../utils/modularPlan'
import type { ModularPlanApi } from '../../../hooks/useModularPlan'

type PlanStepModulesProps = { api: ModularPlanApi; error: string | null }

const GROUPS = Object.entries(modularPlan.groups) as [PlanModule['group'], string][]

/** Paso 2: lista de módulos por grupo, cada uno con su interruptor y su precio mensual. */
export default function PlanStepModules({ api, error }: PlanStepModulesProps) {
  const { state, actions } = api
  const suggested = suggestedFor(state.business)
  return (
    <div className="flex flex-col gap-6">
      {GROUPS.map(([group, title]) => (
        <section key={group} aria-labelledby={`grupo-${group}`} className="flex flex-col gap-2.5">
          <h3 id={`grupo-${group}`} className="font-body text-[0.75rem] font-bold tracking-[0.14em] text-muted uppercase">
            {title}
          </h3>
          {modularPlan.modules
            .filter((m) => m.group === group)
            .map((module) => (
              <ModuleSwitch
                key={module.id}
                module={module}
                on={state.active.includes(module.id)}
                suggested={suggested.includes(module.id)}
                onToggle={actions.toggle}
              />
            ))}
        </section>
      ))}
      {error && (
        <p role="alert" className="text-[0.875rem] text-error">
          {error}
        </p>
      )}
    </div>
  )
}
