import AddOnHint from '../AddOnHint'
import ModuleSwitch from '../ModuleSwitch'
import { modularPlan } from '../../../content/es'
import { suggestedFor } from '../../../utils/modularPlan'
import { useModuleFilter } from '../../../hooks/useModuleFilter'
import type { ModularPlanApi } from '../../../hooks/useModularPlan'

const { guide } = modularPlan

/**
 * Paso 3: módulos con su interruptor y precio. Las pestañas filtran por sugeridos, activos o
 * grupo para encontrar rápido lo que busca.
 */
export default function PlanStepModules({ api }: { api: ModularPlanApi }) {
  const { state, actions } = api
  const suggested = suggestedFor(state.business)
  const { filter, setFilter, tabs, modules } = useModuleFilter(state.active, suggested)
  return (
    <div className="flex flex-col gap-4">
      <AddOnHint hint={api.addOn} onActivate={actions.toggle} />
      <div role="tablist" aria-label={guide.filtersLabel} className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {tabs.map((tab) => {
          const on = filter === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setFilter(tab.id)}
              className={`flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[0.8rem] font-semibold whitespace-nowrap transition-colors duration-[160ms] ${on ? 'border-ink bg-ink text-white' : 'border-line bg-white text-muted hover:text-ink'}`}
            >
              {tab.label}
              <span className={`rounded-full px-1.5 text-[0.7rem] ${on ? 'bg-[rgba(255,255,255,0.18)]' : 'bg-mist'}`}>{tab.count}</span>
            </button>
          )
        })}
      </div>
      <div role="tabpanel" key={filter} className="flex flex-col gap-2.5 animate-[fade-in_250ms_ease-out_both]">
        {modules.map((module) => (
          <ModuleSwitch
            key={module.id}
            module={module}
            on={state.active.includes(module.id)}
            suggested={suggested.includes(module.id)}
            onToggle={actions.toggle}
          />
        ))}
        {modules.length === 0 && <p className="rounded-md bg-mist p-4 text-center text-[0.875rem] text-muted">{guide.noneInFilter}</p>}
      </div>
    </div>
  )
}
