import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { pricing } from '../../content/es'
import { formatColones, type Billed } from '../../utils/pricing'

/**
 * Precio por mes con su detalle: en anual, cuánto se cobra al año y cuánto ahorra.
 * El monto se anima cada vez que cambia (el elemento se vuelve a crear con cada valor).
 */
@Component({
  selector: 'bva-price-line',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-1' },
  template: `
    <p class="m-0 flex items-baseline gap-1.5 whitespace-nowrap" aria-live="polite">
      @for (amount of [quote().perMonth]; track amount) {
        <span [class]="'inline-block font-display leading-none font-extrabold animate-[rise_420ms_var(--ease-brand)_both] ' + amountClass()">{{ money(amount) }}</span>
      }
      <span [class]="'text-[0.85rem] ' + muted()">{{ text.perMonth }}</span>
    </p>
    <p [class]="'m-0 text-[0.8rem] ' + muted()">
      {{ quote().yearlyCharge ? text.billedYearly(money(quote().yearlyCharge!)) : text.billedMonthly }}
    </p>
    @if (quote().yearlySavings > 0) {
      @for (saving of [quote().yearlySavings]; track saving) {
        <span
          [class]="'w-fit rounded-full px-2.5 py-0.5 text-[0.75rem] font-bold animate-[fade-in_300ms_ease-out_both] ' + (onDark() ? 'bg-[rgba(94,234,212,0.14)] text-[#5eead4]' : 'bg-[rgba(15,118,110,0.12)] text-success')"
          >{{ text.savings(money(saving)) }}</span
        >
      }
    }
  `,
})
export class PriceLine {
  readonly quote = input.required<Billed & { yearlySavings: number }>()
  readonly size = input<'lg' | 'md'>('lg')
  readonly onDark = input(false)
  protected readonly text = pricing
  protected readonly muted = computed(() => (this.onDark() ? 'text-muted-on-dark' : 'text-muted'))
  protected readonly amountClass = computed(() => (this.size() === 'lg' ? 'text-[clamp(1.75rem,4vw,2.25rem)]' : 'text-[1.35rem]'))
  protected readonly money = formatColones
}
