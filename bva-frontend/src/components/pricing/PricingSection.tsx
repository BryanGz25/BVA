import Button from '../ui/Button'
import SectionHeading from '../ui/SectionHeading'
import BillingToggle from './BillingToggle'
import PlanCompareTable from './PlanCompareTable'
import BenefitList from './BenefitList'
import PlanCard from './PlanCard'
import { usePricingTable } from '../../hooks/usePricingTable'
import { PATHS } from '../../routing/paths'
import { pricing } from '../../content/es'

const { section } = pricing

/**
 * Planes y precios: los tres planes de página blanca y la página modular, con selector de pago
 * mensual o anual. Cambiar a anual baja los precios y desbloquea beneficios a la vista.
 */
export default function PricingSection() {
  const { billing, setBilling, blankPlans, modular, benefits, tryPlan } = usePricingTable()
  return (
    <section id="planes" className="scroll-mt-[var(--spacing-header)] bg-mist py-28 max-[860px]:py-20" aria-labelledby="planes-title">
      <div className="page-container flex flex-col gap-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading id="planes-title" eyebrow={section.eyebrow} title={section.title} lead={section.lead} />
          <BillingToggle value={billing} onChange={setBilling} />
        </div>

        <div className="grid grid-cols-4 gap-5 pt-3 max-[1100px]:grid-cols-2 max-[620px]:grid-cols-1">
          {blankPlans.map((plan) => (
            <PlanCard
              key={plan.id}
              name={`${section.blankTitle} ${plan.name}`}
              tagline={plan.tagline}
              quote={plan.quote}
              features={plan.features}
              badge={plan.popular ? section.popular : undefined}
              featured={plan.popular}
            >
              <Button onClick={() => tryPlan(plan.id)} variant={plan.popular ? 'primary' : 'secondary'} onDark={plan.popular} className="w-full">
                {section.blankCta}
              </Button>
            </PlanCard>
          ))}
          <PlanCard
            name={section.modularTitle}
            tagline={section.modularTagline}
            quote={modular.quote}
            features={modular.features}
            badge={section.capBadge(modular.cap)}
            pricePrefix={section.modularFrom}
          >
            <Button to={PATHS.modularPlan} className="w-full">
              {section.modularCta}
            </Button>
          </PlanCard>
        </div>

        <PlanCompareTable />

        <div className="grid grid-cols-[1fr_auto] items-start gap-6 rounded-lg border border-line bg-white p-6 max-[860px]:grid-cols-1">
          <BenefitList benefits={benefits} />
          <p className="max-w-[26rem] text-[0.85rem] text-muted">{pricing.note}</p>
        </div>
      </div>
    </section>
  )
}
