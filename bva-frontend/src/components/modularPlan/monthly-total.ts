import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { modularPlan, pricing } from '../../content/es'
import { formatColones, type ModularQuote } from '../../utils/pricing'
import { useValueDelta } from '../../hooks/useWizardUi'

const { guide } = modularPlan

/**
 * Mensualidad del plan, siempre a la vista. Se anuncia al cambiar (aria-live), hace una pequeña
 * animación cada vez que sube o baja y muestra cuánto ahorra al año.
 */
@Component({
  selector: 'bva-monthly-total',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative flex flex-wrap items-end justify-between gap-x-4 gap-y-2 rounded-md bg-ink p-4 text-white' },
  template: `
    @if (change().delta !== 0) {
      @for (k of [change().id]; track k) {
        <span aria-hidden="true" [class]="'pointer-events-none absolute -top-3 right-4 animate-toast-in rounded-full px-2.5 py-1 text-[0.75rem] font-bold shadow-md ' + (change().delta > 0 ? 'bg-blue text-white' : 'bg-success text-white')">
          {{ change().delta > 0 ? '+' : '−' }}{{ deltaText() }}
        </span>
      }
    }
    <div class="flex flex-col gap-1">
      <span class="text-[0.75rem] font-semibold tracking-[0.12em] text-muted-on-dark uppercase">{{ guide.monthly }}</span>
      <span class="text-[0.8rem] text-muted-on-dark">{{ guide.modulesCount(count()) }}</span>
      @if (quote().yearlySavings > 0) {
        @for (k of [quote().yearlySavings]; track k) {
          <span class="w-fit animate-[fade-in_300ms_ease-out_both] rounded-full bg-[rgba(94,234,212,0.14)] px-2 py-0.5 text-[0.7rem] font-bold text-[#5eead4]">{{ savings() }}</span>
        }
      }
    </div>
    <p aria-live="polite" class="m-0 flex items-baseline gap-1.5 whitespace-nowrap">
      @for (k of [quote().perMonth]; track k) {
        <span class="inline-block animate-tick font-display text-[clamp(1.35rem,5vw,1.6rem)] leading-none font-extrabold">{{ money(k) }}</span>
      }
      <span class="text-[0.85rem] text-muted-on-dark">{{ perMonth }}</span>
    </p>
  `,
})
export class MonthlyTotal {
  readonly quote = input.required<ModularQuote>()
  readonly count = input.required<number>()
  protected readonly guide = guide
  protected readonly perMonth = pricing.perMonth
  protected readonly change = useValueDelta(() => this.quote().perMonth)
  protected readonly deltaText = computed(() => formatColones(Math.abs(this.change().delta)))
  protected readonly savings = computed(() => pricing.savings(formatColones(this.quote().yearlySavings)))
  protected money(value: number) {
    return formatColones(value)
  }
}
