import { ChangeDetectionStrategy, Component } from '@angular/core'
import { Button } from '../ui/button'
import { TextInput } from '../ui/text-input'
import { useSavingsCalculator } from '../../hooks/useSavingsCalculator'
import { PATHS } from '../../routing/paths'
import { SAVINGS_LIMITS } from '../../utils/savings'
import { formatColones } from '../../utils/pricing'
import { savings } from '../../content/es'

/** Calculadora simple: cuántas horas y cuánto dinero se podrían recuperar cada mes. */
@Component({
  selector: 'bva-savings-calculator',
  imports: [Button, TextInput],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section class="grid grid-cols-2 gap-6 rounded-lg border border-line bg-white p-6 max-[860px]:grid-cols-1" aria-labelledby="ahorro-title">
      <div class="flex flex-col gap-4">
        <h2 id="ahorro-title" class="text-[1.5rem]">{{ text.title }}</h2>
        <p class="text-muted">{{ text.lead }}</p>
        <bva-text-input id="ahorro-horas" name="hours" type="number" inputmode="decimal" [min]="0" [max]="limits.hours" [label]="text.hours" (blurred)="calc.blurHours()" [(value)]="calc.hours" />
        <p class="-mt-2 text-[0.8rem] text-muted">{{ text.hoursHelp }}</p>
        <bva-text-input id="ahorro-costo" name="rate" type="number" inputmode="numeric" [min]="0" [max]="limits.rate" [step]="500" [label]="text.rate" (blurred)="calc.blurRate()" [(value)]="calc.rate" />
        <p class="-mt-2 text-[0.8rem] text-muted">{{ text.rateHelp }}</p>
        <fieldset class="m-0 flex flex-wrap gap-2 border-0 p-0">
          <legend class="mb-2 text-[0.9rem] font-semibold">{{ text.share }}</legend>
          @for (option of text.shareOptions; track option.value) {
            <button
              type="button"
              [attr.aria-pressed]="calc.share() === option.value"
              (click)="calc.share.set(option.value)"
              [class]="'min-h-11 cursor-pointer rounded-md border px-4 text-[0.875rem] font-semibold ' + (calc.share() === option.value ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:border-ink')"
            >{{ option.label }}</button>
          }
        </fieldset>
      </div>
      <div class="flex flex-col justify-center gap-3 rounded-lg bg-ink p-6 text-white">
        <div aria-live="polite" class="flex flex-col gap-2">
          <p class="text-[0.9rem] text-muted-on-dark">{{ text.resultLabel }}</p>
          <p class="font-display text-[2.5rem] font-extrabold">{{ text.resultHours(String(calc.result().hours)) }}</p>
          <p class="text-[1.0625rem]">{{ text.resultMoney(money(calc.result().money)) }}</p>
        </div>
        <p class="text-[0.8rem] text-muted-on-dark">{{ text.disclaimer }}</p>
        <bva-button [to]="contact" className="self-start">{{ text.cta }}</bva-button>
      </div>
    </section>
  `,
})
export class SavingsCalculator {
  protected readonly calc = useSavingsCalculator()
  protected readonly text = savings
  protected readonly limits = SAVINGS_LIMITS
  protected readonly contact = PATHS.contact
  protected readonly String = String
  protected money(value: number) {
    return formatColones(value)
  }
}
