import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { Button } from '../../ui/button'
import { BillingToggle } from '../../pricing/billing-toggle'
import { BenefitList } from '../../pricing/benefit-list'
import { PriceLine } from '../../pricing/price-line'
import { JourneySteps } from '../../ui/journey-steps'
import { modularPlan, pricing } from '../../../content/es'
import { benefitsFor, formatColones, modulePrice } from '../../../utils/pricing'
import type { ModularPlanApi } from '../../../hooks/useModularPlan'

const LINE = 'flex justify-between gap-4 px-5 py-2'

/** Paso 5: forma de pago, detalle de la mensualidad (paquete y tope), beneficios y contacto. */
@Component({
  selector: 'bva-plan-step-summary',
  imports: [Button, BillingToggle, BenefitList, PriceLine, JourneySteps],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-5' },
  template: `
    @let q = api().quote();
    <bva-billing-toggle [value]="api().state().billing" (changed)="api().actions.setBilling($event)" className="self-start" />
    <bva-price-line [quote]="q" />
    <div class="rounded-md border border-line bg-white">
      <p class="border-b border-line px-5 py-3 text-[0.8rem] font-semibold tracking-[0.12em] text-muted uppercase">{{ text.title }}</p>
      <ul class="m-0 flex list-none flex-col p-0 py-1 text-[0.9rem]">
        <li [class]="line">
          <span class="text-muted">{{ text.base }}</span>
          <span class="font-semibold whitespace-nowrap">{{ money(q.base) }}</span>
        </li>
        @for (m of rows(); track m.id) {
          <li [class]="line + ' animate-[fade-in_300ms_ease-out_both]'">
            <span>{{ m.name }}</span>
            <span class="font-semibold whitespace-nowrap">{{ money(price(m.id)) }}</span>
          </li>
        }
        @if (q.discount > 0) {
          <li [class]="line + ' text-success'">
            <span>{{ text.bundle(round(q.discountRate * 100)) }}</span>
            <span class="font-semibold whitespace-nowrap">−{{ money(q.discount) }}</span>
          </li>
        }
        @if (q.capSavings > 0) {
          <li [class]="line + ' text-success'">
            <span>{{ text.cap }}</span>
            <span class="font-semibold whitespace-nowrap">−{{ money(q.capSavings) }}</span>
          </li>
        }
        <li [class]="line + ' border-t border-line py-3'">
          <span class="font-semibold">{{ text.monthly }}</span>
          <span class="font-bold whitespace-nowrap">{{ money(q.monthly) }} <span class="font-normal text-muted">{{ perMonth }}</span></span>
        </li>
        @if (q.yearlyCharge) {
          <li [class]="line + ' pb-3'">
            <span>{{ text.yearly }}</span>
            <span class="font-bold whitespace-nowrap">{{ money(q.yearlyCharge) }}</span>
          </li>
        }
      </ul>
    </div>
    <bva-benefit-list [benefits]="benefits()" />
    <p class="text-[0.8rem] leading-snug text-muted">{{ note }}</p>
    <div class="flex flex-col gap-3">
      <bva-button className="w-full" (click)="api().wantThisPlan()">{{ text.want }}</bva-button>
      <bva-button variant="secondary" className="w-full" (click)="api().actions.goTo(2)">{{ text.change }}</bva-button>
    </div>
    <div class="rounded-md border border-line p-4"><bva-journey-steps [compact]="true" /></div>
  `,
})
export class PlanStepSummary {
  readonly api = input.required<ModularPlanApi>()
  protected readonly text = modularPlan.summary
  protected readonly line = LINE
  protected readonly perMonth = pricing.perMonth
  protected readonly note = pricing.note
  protected readonly rows = computed(() => modularPlan.modules.filter((m) => this.api().state().active.includes(m.id)))
  protected readonly benefits = computed(() => benefitsFor('modular', this.api().state().billing))
  protected money(value: number) {
    return formatColones(value)
  }
  protected price(id: string) {
    return modulePrice(id)
  }
  protected round(value: number) {
    return Math.round(value)
  }
}
