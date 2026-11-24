import Button from '../../ui/Button'
import { modularPlan } from '../../../content/es'
import { PLAN_BASE_PRICE } from '../../../config/modularPlan'
import { formatColones, modulePrice } from '../../../utils/modularPlan'
import type { ModularPlanApi } from '../../../hooks/useModularPlan'

type PlanStepSummaryProps = { api: ModularPlanApi }

const { summary, guide } = modularPlan

/** Paso 3: detalle de la mensualidad, módulo por módulo, y paso a contacto con el plan escrito. */
export default function PlanStepSummary({ api }: PlanStepSummaryProps) {
  const { state, total, actions, wantThisPlan } = api
  const rows = modularPlan.modules.filter((m) => state.active.includes(m.id))
  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-md border border-line bg-white">
        <p className="border-b border-line px-5 py-3 text-[0.8rem] font-semibold tracking-[0.12em] text-muted uppercase">
          {summary.title}
        </p>
        <ul className="m-0 flex list-none flex-col p-0 text-[0.95rem]">
          <li className="flex justify-between gap-4 px-5 py-2.5">
            <span className="text-muted">{summary.base}</span>
            <span className="font-semibold whitespace-nowrap">{formatColones(PLAN_BASE_PRICE)}</span>
          </li>
          {rows.map((m) => (
            <li key={m.id} className="flex justify-between gap-4 px-5 py-2.5 animate-[fade-in_300ms_ease-out_both]">
              <span>{m.name}</span>
              <span className="font-semibold whitespace-nowrap">{formatColones(modulePrice(m.id))}</span>
            </li>
          ))}
          <li className="flex items-baseline justify-between gap-4 border-t border-line px-5 py-3.5">
            <span className="font-semibold">{summary.total}</span>
            <span className="font-display text-[1.35rem] font-extrabold whitespace-nowrap">
              {formatColones(total)} <span className="font-body text-[0.85rem] font-normal text-muted">{guide.perMonth}</span>
            </span>
          </li>
        </ul>
      </div>
      <p className="text-[0.8rem] leading-snug text-muted">{summary.note}</p>
      <div className="flex flex-col gap-3">
        <Button onClick={wantThisPlan} className="w-full">
          {summary.want}
        </Button>
        <Button variant="secondary" onClick={() => actions.goTo(1)} className="w-full">
          {summary.change}
        </Button>
      </div>
    </div>
  )
}
