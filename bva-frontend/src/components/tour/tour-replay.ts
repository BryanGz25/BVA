import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { tour } from '../../content/es'
import type { GuidedTourApi } from '../../hooks/useGuidedTour'

/** Botón pequeño «¿Cómo funciona?» para volver a ver el recorrido; cabe junto al progreso. */
@Component({
  selector: 'bva-tour-replay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <button
      type="button"
      (click)="api().start()"
      [class]="'inline-flex cursor-pointer items-center gap-1.5 self-start rounded-full border border-[rgba(47,91,255,0.3)] font-semibold text-blue-strong hover:bg-[rgba(47,91,255,0.08)] ' + size()"
    >
      <span aria-hidden="true" class="grid size-4.5 place-items-center rounded-full bg-blue text-[0.65rem] text-white">?</span>
      {{ text.replay }}
    </button>
  `,
})
export class TourReplay {
  readonly api = input.required<GuidedTourApi>()
  readonly compact = input(false)
  protected readonly text = tour
  protected readonly size = computed(() => (this.compact() ? 'min-h-7 px-2 text-[0.75rem]' : 'min-h-9 px-3 text-[0.8rem]'))
}
