import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { ChoiceTile } from '../ui/choice-tile'
import { BillingToggle } from './billing-toggle'
import { PriceLine } from './price-line'
import { BenefitList } from './benefit-list'
import { blankPreview, pricing } from '../../content/es'
import { benefitsFor, blankQuote, formatColones, type Billing } from '../../utils/pricing'

/** Elección del plan de página blanca: forma de pago, tres planes, lo que trae y sus beneficios. */
@Component({
  selector: 'bva-blank-plan-picker',
  imports: [ChoiceTile, BillingToggle, PriceLine, BenefitList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-5' },
  template: `
    <bva-billing-toggle [value]="billing()" (changed)="billingChange.emit($event)" className="self-start" />
    <div role="group" [attr.aria-label]="text.publish.planTitle" class="grid grid-cols-3 gap-2.5 max-[460px]:grid-cols-1">
      @for (p of plans; track p.id) {
        <bva-choice-tile [selected]="plan() === p.id" (picked)="planChange.emit(p.id)" className="flex flex-col gap-1 px-3.5 py-3 pr-7">
          @if (p.popular) {
            <span class="w-fit rounded-full bg-blue px-2 py-0.5 text-[0.6rem] font-bold tracking-[0.06em] text-white uppercase">{{ pricingText.section.popular }}</span>
          }
          <span class="font-semibold">{{ p.name }}</span>
          @for (b of [billing()]; track b) {
            <span class="text-[0.9rem] font-bold text-ink animate-[fade-in_300ms_ease-out_both]">
              {{ money(perMonth(p.id)) }}<span class="text-[0.75rem] font-normal text-muted"> {{ pricingText.perMonth }}</span>
            </span>
          }
        </bva-choice-tile>
      }
    </div>
    <div class="flex flex-col gap-4 rounded-md border border-line bg-white p-4">
      <bva-price-line [quote]="quote()" size="md" />
      <div class="flex flex-col gap-2">
        <p class="text-[0.75rem] font-bold tracking-[0.12em] text-muted uppercase">{{ text.publish.planFeatures }}</p>
        @for (s of [selected()]; track s.id) {
          <ul class="m-0 flex list-none flex-col gap-1.5 p-0 animate-[fade-in_300ms_ease-out_both]">
            @for (f of s.features; track f) {
              <li class="flex gap-2 text-[0.9rem]"><span aria-hidden="true" class="text-blue">✓</span>{{ f }}</li>
            }
          </ul>
        }
      </div>
      <bva-benefit-list [benefits]="benefits()" />
    </div>
  `,
})
export class BlankPlanPicker {
  readonly plan = input.required<string>()
  readonly billing = input.required<Billing>()
  readonly planChange = output<string>()
  readonly billingChange = output<Billing>()
  protected readonly text = blankPreview
  protected readonly pricingText = pricing
  protected readonly plans = pricing.blankPlans
  protected readonly money = formatColones
  protected readonly selected = computed(() => pricing.blankPlans.find((p) => p.id === this.plan()) ?? pricing.blankPlans[1]!)
  protected readonly quote = computed(() => blankQuote(this.plan(), this.billing()))
  protected readonly benefits = computed(() => benefitsFor('blanca', this.billing()))
  protected perMonth(id: string) {
    return blankQuote(id, this.billing()).perMonth
  }
}
