import ChoiceTile from '../ui/ChoiceTile'
import BillingToggle from './BillingToggle'
import PriceLine from './PriceLine'
import BenefitList from './BenefitList'
import { blankPreview, pricing } from '../../content/es'
import { benefitsFor, blankQuote, formatColones, type Billing } from '../../utils/pricing'

type BlankPlanPickerProps = {
  plan: string
  billing: Billing
  onPlan: (id: string) => void
  onBilling: (value: Billing) => void
}

/** Elección del plan de página blanca: forma de pago, tres planes, lo que trae y sus beneficios. */
export default function BlankPlanPicker({ plan, billing, onPlan, onBilling }: BlankPlanPickerProps) {
  const selected = pricing.blankPlans.find((p) => p.id === plan) ?? pricing.blankPlans[1]
  return (
    <div className="flex flex-col gap-5">
      <BillingToggle value={billing} onChange={onBilling} className="self-start" />
      <div role="group" aria-label={blankPreview.publish.planTitle} className="grid grid-cols-3 gap-2.5 max-[460px]:grid-cols-1">
        {pricing.blankPlans.map((p) => (
          <ChoiceTile
            key={p.id}
            selected={plan === p.id}
            onSelect={() => onPlan(p.id)}
            className="flex flex-col gap-1 px-3.5 py-3 pr-7"
          >
            {p.popular && (
              <span className="w-fit rounded-full bg-blue px-2 py-0.5 text-[0.6rem] font-bold tracking-[0.06em] text-white uppercase">
                {pricing.section.popular}
              </span>
            )}
            <span className="font-semibold">{p.name}</span>
            <span key={billing} className="text-[0.9rem] font-bold text-ink animate-[fade-in_300ms_ease-out_both]">
              {formatColones(blankQuote(p.id, billing).perMonth)}
              <span className="text-[0.75rem] font-normal text-muted"> {pricing.perMonth}</span>
            </span>
          </ChoiceTile>
        ))}
      </div>
      <div className="flex flex-col gap-4 rounded-md border border-line bg-white p-4">
        <PriceLine quote={blankQuote(plan, billing)} size="md" />
        <div className="flex flex-col gap-2">
          <p className="text-[0.75rem] font-bold tracking-[0.12em] text-muted uppercase">{blankPreview.publish.planFeatures}</p>
          <ul key={selected.id} className="m-0 flex list-none flex-col gap-1.5 p-0 animate-[fade-in_300ms_ease-out_both]">
            {selected.features.map((f) => (
              <li key={f} className="flex gap-2 text-[0.9rem]">
                <span aria-hidden="true" className="text-blue">✓</span>
                {f}
              </li>
            ))}
          </ul>
        </div>
        <BenefitList benefits={benefitsFor('blanca', billing)} />
      </div>
    </div>
  )
}
