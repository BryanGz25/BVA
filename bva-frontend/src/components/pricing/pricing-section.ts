import { ChangeDetectionStrategy, Component } from '@angular/core'
import { Button } from '../ui/button'
import { SectionHeading } from '../ui/section-heading'
import { BillingToggle } from './billing-toggle'
import { BenefitList } from './benefit-list'
import { PlanCard } from './plan-card'
import { usePricingTable } from '../../hooks/usePricingTable'
import { PATHS } from '../../routing/paths'
import { pricing } from '../../content/es'

/**
 * Planes y precios: los tres planes de página blanca y la página modular, con selector de pago
 * mensual o anual. Cambiar a anual baja los precios y desbloquea beneficios a la vista.
 */
@Component({
  selector: 'bva-pricing-section',
  imports: [Button, SectionHeading, BillingToggle, BenefitList, PlanCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section id="planes" class="scroll-mt-header bg-mist py-28 max-[860px]:py-20" aria-labelledby="planes-title">
      <div class="page-container flex flex-col gap-10">
        <div class="flex flex-wrap items-end justify-between gap-6">
          <bva-section-heading id="planes-title" [eyebrow]="section.eyebrow" [title]="section.title" [lead]="section.lead" />
          <bva-billing-toggle [value]="table.billing()" (changed)="table.setBilling($event)" />
        </div>

        <div class="grid grid-cols-4 gap-5 pt-3 max-[1100px]:grid-cols-2 max-[620px]:grid-cols-1">
          @for (plan of table.blankPlans(); track plan.id) {
            <bva-plan-card
              [name]="section.blankTitle + ' ' + plan.name"
              [tagline]="plan.tagline"
              [quote]="plan.quote"
              [features]="plan.features"
              [badge]="plan.popular ? section.popular : undefined"
              [featured]="!!plan.popular"
            >
              <bva-button (click)="table.tryPlan(plan.id)" [variant]="plan.popular ? 'primary' : 'secondary'" [onDark]="!!plan.popular" className="w-full">{{ section.blankCta }}</bva-button>
            </bva-plan-card>
          }
          <bva-plan-card
            [name]="section.modularTitle"
            [tagline]="section.modularTagline"
            [quote]="table.modular().quote"
            [features]="table.modular().features"
            [badge]="section.capBadge(table.modular().cap)"
            [pricePrefix]="section.modularFrom"
          >
            <bva-button [to]="modularPlan" className="w-full">{{ section.modularCta }}</bva-button>
          </bva-plan-card>
        </div>

        <div class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-6 rounded-lg border border-line bg-white p-6 max-[860px]:grid-cols-1">
          <bva-benefit-list [benefits]="table.benefits()" />
          <p class="max-w-104 text-[0.85rem] text-muted">{{ note }}</p>
        </div>
      </div>
    </section>
  `,
})
export class PricingSection {
  protected readonly section = pricing.section
  protected readonly note = pricing.note
  protected readonly modularPlan = PATHS.modularPlan
  protected readonly table = usePricingTable()
}
