import ChoiceTile from '../../ui/ChoiceTile'
import { modularPlan, pricing } from '../../../content/es'
import { packModules } from '../../../utils/modularPlan'
import { formatColones, modularQuote } from '../../../utils/pricing'
import type { ModularPlanApi } from '../../../hooks/useModularPlan'

/** Paso 2: plantillas de plan. Cada una muestra cuántos módulos trae y cuánto cuesta al mes. */
export default function PlanStepPack({ api }: { api: ModularPlanApi }) {
  const { state, actions } = api
  return (
    <div role="group" aria-label={modularPlan.steps[1].title} className="grid grid-cols-2 gap-3 max-[420px]:grid-cols-1">
      {modularPlan.packs.map((pack) => {
        const modules = packModules(pack.id, state.business, state.active)
        const quote = modularQuote(modules, state.billing)
        return (
          <ChoiceTile
            key={pack.id}
            selected={state.pack === pack.id}
            onSelect={() => actions.choosePack(pack.id)}
            className="flex flex-col gap-1.5 p-4 pr-8"
          >
            {pack.popular && (
              <span className="w-fit rounded-full bg-blue px-2 py-0.5 text-[0.6rem] font-bold tracking-[0.06em] text-white uppercase">
                {modularPlan.packMeta.popular}
              </span>
            )}
            <span className="font-semibold">{pack.name}</span>
            <span className="text-[0.8rem] leading-snug text-muted">{pack.summary}</span>
            <span className="mt-1 text-[0.8rem] text-muted">{modularPlan.packMeta.modules(modules.length)}</span>
            <span key={`${quote.perMonth}-${state.billing}`} className="text-[1.05rem] font-bold text-ink animate-[fade-in_300ms_ease-out_both]">
              {formatColones(quote.perMonth)}
              <span className="text-[0.75rem] font-normal text-muted"> {pricing.perMonth}</span>
            </span>
          </ChoiceTile>
        )
      })}
    </div>
  )
}
