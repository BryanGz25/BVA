import Button from '../../ui/Button'
import BillingToggle from '../../pricing/BillingToggle'
import BenefitList from '../../pricing/BenefitList'
import PriceLine from '../../pricing/PriceLine'
import JourneySteps from '../../ui/JourneySteps'
import { modularPlan, pricing } from '../../../content/es'
import { benefitsFor, formatColones, modulePrice } from '../../../utils/pricing'
import type { ModularPlanApi } from '../../../hooks/useModularPlan'

const { summary } = modularPlan

/** Paso 5: forma de pago, detalle de la mensualidad (paquete y tope), beneficios y contacto. */
export default function PlanStepSummary({ api }: { api: ModularPlanApi }) {
  const { state, quote, actions, wantThisPlan } = api
  const rows = modularPlan.modules.filter((m) => state.active.includes(m.id))
  const line = 'flex justify-between gap-4 px-5 py-2'
  return (
    <div className="flex flex-col gap-5">
      <BillingToggle value={state.billing} onChange={actions.setBilling} className="self-start" />
      <PriceLine quote={quote} />
      <div className="rounded-md border border-line bg-white">
        <p className="border-b border-line px-5 py-3 text-[0.8rem] font-semibold tracking-[0.12em] text-muted uppercase">{summary.title}</p>
        <ul className="m-0 flex list-none flex-col py-1 p-0 text-[0.9rem]">
          <li className={line}>
            <span className="text-muted">{summary.base}</span>
            <span className="font-semibold whitespace-nowrap">{formatColones(quote.base)}</span>
          </li>
          {rows.map((m) => (
            <li key={m.id} className={`${line} animate-[fade-in_300ms_ease-out_both]`}>
              <span>{m.name}</span>
              <span className="font-semibold whitespace-nowrap">{formatColones(modulePrice(m.id))}</span>
            </li>
          ))}
          {quote.discount > 0 && (
            <li className={`${line} text-success`}>
              <span>{summary.bundle(Math.round(quote.discountRate * 100))}</span>
              <span className="font-semibold whitespace-nowrap">−{formatColones(quote.discount)}</span>
            </li>
          )}
          {quote.capSavings > 0 && (
            <li className={`${line} text-success`}>
              <span>{summary.cap}</span>
              <span className="font-semibold whitespace-nowrap">−{formatColones(quote.capSavings)}</span>
            </li>
          )}
          <li className={`${line} border-t border-line py-3`}>
            <span className="font-semibold">{summary.monthly}</span>
            <span className="font-bold whitespace-nowrap">
              {formatColones(quote.monthly)} <span className="font-normal text-muted">{pricing.perMonth}</span>
            </span>
          </li>
          {quote.yearlyCharge && (
            <li className={`${line} pb-3`}>
              <span>{summary.yearly}</span>
              <span className="font-bold whitespace-nowrap">{formatColones(quote.yearlyCharge)}</span>
            </li>
          )}
        </ul>
      </div>
      <BenefitList benefits={benefitsFor('modular', state.billing)} />
      <p className="text-[0.8rem] leading-snug text-muted">{pricing.note}</p>
      <div className="flex flex-col gap-3">
        <Button onClick={wantThisPlan} className="w-full">{summary.want}</Button>
        <Button variant="secondary" onClick={() => actions.goTo(2)} className="w-full">{summary.change}</Button>
      </div>
      <div className="rounded-md border border-line p-4">
        <JourneySteps compact />
      </div>
    </div>
  )
}
