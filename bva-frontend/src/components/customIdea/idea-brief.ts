import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { Button } from '../ui/button'
import { IdeaBriefList } from './idea-brief-list'
import { PATHS } from '../../routing/paths'
import { customIdea } from '../../content/es'
import type { CustomIdeaApi } from '../../hooks/useCustomIdea'

/**
 * «Su idea en una hoja»: el resumen que se arma en vivo mientras la persona responde y, debajo,
 * la sugerencia del camino más simple que la resuelve (blanca, modular o a la medida).
 */
@Component({
  selector: 'bva-idea-brief',
  imports: [Button, IdeaBriefList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4', role: 'complementary', '[attr.aria-label]': 'text.brief.title' },
  template: `
    <div class="relative overflow-hidden rounded-lg border border-line bg-white p-6 shadow-[0_24px_60px_-30px_rgba(10,10,11,0.25)]">
      <span aria-hidden="true" class="absolute inset-x-0 top-0 h-1.5 bg-[linear-gradient(90deg,var(--color-blue),#7a95ff)]"></span>
      <p class="mb-1 font-display text-[1.2rem] font-bold">{{ text.brief.title }}</p>
      <p class="mb-5 text-[0.85rem] text-muted">{{ text.brief.empty }}</p>
      <bva-idea-brief-list [state]="api().state()" />
    </div>
    @if (advice(); as a) {
      @for (k of [api().suggestion()]; track k) {
        <div role="status" [class]="'flex animate-[rise_420ms_var(--ease-brand)_both] flex-col gap-2 rounded-lg border p-5 ' + (k === 'medida' ? 'border-[rgba(15,118,110,0.35)] bg-[rgba(15,118,110,0.06)]' : 'border-[rgba(47,91,255,0.3)] bg-[rgba(47,91,255,0.06)]')">
          <p class="font-semibold">{{ a.title }}</p>
          <p class="text-[0.875rem] leading-snug text-muted">{{ a.text }}</p>
          @if (alternative(); as alt) {
            <bva-button [to]="alt.to" variant="secondary" className="mt-1 self-start">{{ alt.label }}</bva-button>
          }
        </div>
      }
    }
  `,
})
export class IdeaBrief {
  readonly api = input.required<CustomIdeaApi>()
  protected readonly text = customIdea
  protected readonly advice = computed(() => {
    const s = this.api().suggestion()
    return s ? customIdea.suggestion[s] : null
  })
  protected readonly alternative = computed(() => {
    const s = this.api().suggestion()
    if (s === 'blanca') return { to: PATHS.blankPreview, label: customIdea.suggestion.blanca.cta }
    if (s === 'modular') return { to: PATHS.modularPlan, label: customIdea.suggestion.modular.cta }
    return null
  })
}
