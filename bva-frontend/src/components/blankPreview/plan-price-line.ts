import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { blankPreview, pricing } from '../../content/es'
import { blankQuote, formatColones } from '../../utils/pricing'
import type { Draft } from '../../utils/blankPreview'

/**
 * Plan y precio de la página blanca siempre a la vista mientras se arma (como la mensualidad de la
 * modular): así la persona sabe cuánto cuesta lo que está armando antes de llegar al final.
 */
@Component({
  selector: 'bva-plan-price-line',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex items-center justify-between gap-2 rounded-md bg-ink px-4 py-2 text-white' },
  template: `
    <p aria-live="polite" class="m-0 flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-[0.8rem]">
      <span class="text-muted-on-dark">{{ text.plan(plan()) }}</span>
      <span class="font-display text-[1.1rem] font-bold">{{ price() }}</span>
      <span class="text-muted-on-dark">{{ perMonth }}</span>
    </p>
    @if (canSeePlans()) {
      <button type="button" (click)="seePlans.emit()" class="shrink-0 cursor-pointer text-[0.78rem] font-semibold text-blue-soft underline-offset-4 hover:underline">{{ text.change }}</button>
    }
  `,
})
export class PlanPriceLine {
  readonly draft = input.required<Draft>()
  /** Mostrar el enlace para ir al paso del plan; solo si ya se puede llegar a él. */
  readonly canSeePlans = input(false)
  readonly seePlans = output<void>()
  protected readonly text = blankPreview.priceLine
  protected readonly perMonth = pricing.perMonth
  protected readonly plan = computed(() => pricing.blankPlans.find((p) => p.id === this.draft().plan)?.name ?? this.draft().plan)
  protected readonly price = computed(() => formatColones(blankQuote(this.draft().plan, this.draft().billing).perMonth))
}
