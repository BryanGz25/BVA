import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { Button } from '../ui/button'
import { PriceLine } from '../pricing/price-line'
import { chooser, modularPlan, pricing } from '../../content/es'
import type { Recommendation } from '../../utils/chooser'

/**
 * Tarjeta con la recomendación: qué tipo de página, por qué, qué incluye y cuánto cuesta.
 * Cambia al instante con cada opción marcada y lleva al asistente con todo ya elegido.
 */
@Component({
  selector: 'bva-chooser-result',
  imports: [Button, PriceLine],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (recommendation(); as rec) {
      <div aria-live="polite" class="flex flex-col gap-5 rounded-lg border border-blue bg-ink-soft p-6 shadow-[0_30px_60px_-30px_rgba(47,91,255,0.6)]">
        @for (k of [rec.kind + includes().join()]; track k) {
          <div class="flex animate-[rise_420ms_var(--ease-brand)_both] flex-col gap-1">
            <span class="text-[0.75rem] font-bold tracking-[0.14em] text-blue-soft uppercase">{{ text.resultTitle }}</span>
            <p class="font-display text-[1.75rem] leading-tight font-bold text-white">{{ title() }}</p>
            <p class="text-[0.9rem] text-muted-on-dark">{{ blank() ? text.blankReason : text.modularReason }}</p>
          </div>
        }
        <p class="text-[0.85rem] text-muted-on-dark">
          <span class="font-semibold text-white">{{ text.why }}</span> {{ rec.reasons.join(', ') }}.
        </p>
        <div class="flex flex-col gap-2">
          <span class="text-[0.75rem] font-bold tracking-[0.12em] text-muted-on-dark uppercase">{{ text.includes }}</span>
          <ul class="m-0 flex list-none flex-wrap gap-1.5 p-0">
            @for (item of includes(); track item) {
              <li class="animate-[fade-in_300ms_ease-out_both] rounded-full bg-[rgba(255,255,255,0.08)] px-3 py-1 text-[0.8rem] text-white">{{ item }}</li>
            }
          </ul>
        </div>
        <div class="flex flex-col gap-1">
          <span class="text-[0.75rem] font-bold tracking-[0.12em] text-muted-on-dark uppercase">{{ text.estimate }}</span>
          <bva-price-line [quote]="quote()" [onDark]="true" />
        </div>
        <div class="flex flex-col gap-2">
          <bva-button className="w-full" (click)="open.emit(rec)">{{ blank() ? text.goBlank : text.goModular }} →</bva-button>
          @if (alternative(); as alt) {
            <button
              type="button"
              (click)="open.emit(alt)"
              class="cursor-pointer self-center text-[0.85rem] font-semibold text-muted-on-dark underline underline-offset-4 hover:text-white"
            >
              {{ text.other[rec.kind] }}
            </button>
          }
        </div>
      </div>
    } @else {
      <div class="grid min-h-64 place-items-center rounded-lg border-2 border-dashed border-line-dark p-8 text-center text-muted-on-dark">{{ text.empty }}</div>
    }
  `,
})
export class ChooserResult {
  readonly recommendation = input<Recommendation | null>(null)
  readonly alternative = input<Recommendation | null>(null)
  readonly open = output<Recommendation>()
  protected readonly text = chooser
  protected readonly blank = computed(() => this.recommendation()?.kind === 'blanca')
  private readonly plan = computed(() => {
    const rec = this.recommendation()
    return rec?.kind === 'blanca' ? pricing.blankPlans.find((p) => p.id === rec.plan) : undefined
  })
  protected readonly title = computed(() =>
    this.blank() ? `${pricing.section.blankTitle} ${this.plan()?.name ?? ''}` : pricing.section.modularTitle,
  )
  protected readonly includes = computed<string[]>(() => {
    const rec = this.recommendation()
    if (!rec) return []
    return rec.kind === 'blanca'
      ? [...(this.plan()?.features ?? [])]
      : modularPlan.modules.filter((m) => rec.active.includes(m.id)).map((m) => m.name)
  })
  protected readonly quote = computed(() => ({ ...this.recommendation()!.quote, yearlySavings: 0 }))
}
