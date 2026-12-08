import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { chooser, pricing } from '../../content/es'
import { formatColones } from '../../utils/pricing'
import type { Recommendation } from '../../utils/chooser'

/**
 * Solo en celular: barra fija abajo con la recomendación y su precio, que cambia al marcar
 * cada opción. "Ver" baja hasta la tarjeta completa.
 */
@Component({
  selector: 'bva-chooser-mini-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (recommendation(); as rec) {
      <div class="sticky bottom-3 z-20 hidden max-[960px]:block">
        <a
          [href]="'#' + targetId()"
          class="flex animate-[rise_320ms_var(--ease-brand)_both] items-center justify-between gap-3 rounded-full border border-blue bg-ink-soft py-2 pr-19 pl-4 text-white no-underline shadow-[0_12px_30px_-10px_rgba(47,91,255,0.7)]"
        >
          <span class="flex min-w-0 flex-col leading-tight">
            <span class="text-[0.65rem] font-bold tracking-[0.12em] text-blue-soft uppercase">{{ text.resultTitle }}</span>
            @for (k of [summary()]; track k) {
              <span class="animate-[fade-in_250ms_ease-out_both] truncate text-[0.8rem] font-semibold">{{ k }}</span>
            }
          </span>
          <span class="shrink-0 text-[0.8rem] font-bold text-blue-soft">{{ text.see }} ↓</span>
        </a>
      </div>
    }
  `,
})
export class ChooserMiniBar {
  readonly recommendation = input<Recommendation | null>(null)
  readonly targetId = input.required<string>()
  protected readonly text = chooser
  protected readonly summary = computed(() => {
    const rec = this.recommendation()
    if (!rec) return ''
    const name = rec.kind === 'blanca' ? pricing.section.blankTitle : pricing.section.modularTitle
    return `${name} · ${formatColones(rec.quote.perMonth)} ${pricing.perMonth}`
  })
}
