import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { TourReplay } from './tour-replay'
import { tour } from '../../content/es'
import type { GuidedTourApi } from '../../hooks/useGuidedTour'

/**
 * Invitación a ver el recorrido la primera vez. Cuando la persona la cierra o la usa,
 * queda un botón pequeño «¿Cómo funciona?» para volver a verlo cuando quiera.
 * Con `inlineReplay`, el botón para repetirlo va en otro lugar (junto al progreso del asistente).
 */
@Component({
  selector: 'bva-tour-offer',
  imports: [TourReplay],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (api().offerVisible()) {
      <div role="note" class="flex animate-[rise_420ms_var(--ease-brand)_both] flex-col gap-3 rounded-md border border-[rgba(47,91,255,0.25)] bg-[rgba(47,91,255,0.06)] p-4">
        <div class="flex items-start gap-3">
          <span aria-hidden="true" class="grid size-7 shrink-0 place-items-center rounded-full bg-blue text-[0.85rem] font-bold text-white">?</span>
          <div class="flex min-w-0 flex-col gap-1">
            <p class="font-semibold text-ink">{{ text.offerTitle }}</p>
            <p class="text-[0.875rem] leading-snug text-muted">{{ text.offerText }}</p>
          </div>
        </div>
        <div class="flex flex-wrap gap-2 pl-10">
          <button type="button" (click)="api().start()" class="inline-flex min-h-10 cursor-pointer items-center rounded-md bg-blue px-4 text-[0.875rem] font-semibold text-white hover:bg-blue-strong">{{ text.start }}</button>
          <button type="button" (click)="api().dismissOffer()" class="inline-flex min-h-10 cursor-pointer items-center rounded-md px-3 text-[0.875rem] font-semibold text-blue-strong hover:bg-[rgba(47,91,255,0.1)]">{{ text.later }}</button>
        </div>
      </div>
    } @else if (!inlineReplay()) {
      <bva-tour-replay [api]="api()" />
    }
  `,
})
export class TourOffer {
  readonly api = input.required<GuidedTourApi>()
  readonly inlineReplay = input(false)
  protected readonly text = tour
}
