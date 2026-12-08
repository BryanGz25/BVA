import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { pricing } from '../../content/es'
import type { Billing } from '../../utils/pricing'

/** Selector de forma de pago. El anual lleva la etiqueta "2 meses gratis" para invitar a elegirlo. */
@Component({
  selector: 'bva-billing-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'radiogroup', '[attr.aria-label]': 'text.group', '[class]': 'hostClass()' },
  template: `
    @for (option of options; track option) {
      <button
        type="button"
        role="radio"
        [attr.aria-checked]="value() === option"
        (click)="changed.emit(option)"
        [class]="'flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-4 text-[0.875rem] font-semibold transition-colors duration-200 ease-brand ' + tone(option)"
      >
        {{ label(option) }}
        @if (option === 'anual') {
          <span
            [class]="'rounded-full px-2 py-0.5 text-[0.65rem] font-bold tracking-[0.04em] uppercase ' + (value() === option ? 'bg-success text-white' : 'bg-[rgba(15,118,110,0.12)] text-success')"
            >{{ text.annualBadge }}</span
          >
        }
      </button>
    }
  `,
})
export class BillingToggle {
  readonly value = input.required<Billing>()
  readonly onDark = input(false)
  readonly className = input('')
  readonly changed = output<Billing>()
  protected readonly options: Billing[] = ['mensual', 'anual']
  protected readonly text = pricing.billing
  protected readonly hostClass = computed(
    () => `inline-flex rounded-full border p-1 ${this.onDark() ? 'bg-ink-soft border-line-dark' : 'bg-mist border-line'} ${this.className()}`,
  )

  protected label(option: Billing) {
    return this.text[option]
  }

  protected tone(option: Billing) {
    const on = this.value() === option
    if (on) return this.onDark() ? 'bg-white text-ink' : 'bg-ink text-white'
    return this.onDark() ? 'text-muted-on-dark hover:text-white' : 'text-muted hover:text-ink'
  }
}
