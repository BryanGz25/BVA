import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { PriceLine } from './price-line'
import type { Billed } from '../../utils/pricing'

/** Tarjeta de un plan en la tabla de precios: nombre, precio con la forma de pago, qué trae y su botón. */
@Component({
  selector: 'bva-plan-card',
  imports: [PriceLine],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'hostClass()' },
  template: `
    @if (badge()) {
      <span class="absolute -top-3 left-6 rounded-full bg-blue px-3 py-1 text-[0.7rem] font-bold tracking-[0.08em] text-white uppercase">{{ badge() }}</span>
    }
    <div class="flex flex-col gap-1">
      <h3 class="text-[1.5rem]">{{ name() }}</h3>
      <p [class]="'text-[0.9rem] ' + muted()">{{ tagline() }}</p>
    </div>
    <div class="flex flex-col gap-1">
      @if (pricePrefix()) {
        <span [class]="'text-[0.75rem] font-semibold uppercase ' + muted()">{{ pricePrefix() }}</span>
      }
      <bva-price-line [quote]="quote()" [onDark]="featured()" />
    </div>
    <ul class="m-0 flex flex-1 list-none flex-col gap-2 p-0">
      @for (f of features(); track f) {
        <li class="flex gap-2.5 text-[0.9rem]">
          <span aria-hidden="true" [class]="featured() ? 'text-blue-soft' : 'text-blue'">✓</span>
          <span [class]="muted()">{{ f }}</span>
        </li>
      }
    </ul>
    <ng-content />
  `,
})
export class PlanCard {
  readonly name = input.required<string>()
  readonly tagline = input.required<string>()
  readonly quote = input.required<Billed & { yearlySavings: number }>()
  readonly features = input.required<readonly string[]>()
  readonly badge = input<string>()
  /** Plan destacado: fondo oscuro y borde azul. */
  readonly featured = input(false)
  readonly pricePrefix = input<string>()
  protected readonly muted = computed(() => (this.featured() ? 'text-muted-on-dark' : 'text-muted'))
  protected readonly hostClass = computed(
    () =>
      `relative flex flex-col gap-5 rounded-lg border p-6 ${this.featured() ? 'border-blue bg-ink text-white shadow-[0_30px_60px_-30px_rgba(47,91,255,0.6)]' : 'border-line bg-white text-ink'}`,
  )
}
