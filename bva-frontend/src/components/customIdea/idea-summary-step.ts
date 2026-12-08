import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { Button } from '../ui/button'
import { JourneySteps } from '../ui/journey-steps'
import { IdeaBriefList } from './idea-brief-list'
import { customIdea } from '../../content/es'
import type { CustomIdeaApi } from '../../hooks/useCustomIdea'

/** Último paso: la idea completa, qué pasa después y el botón para enviarla. */
@Component({
  selector: 'bva-idea-summary-step',
  imports: [Button, JourneySteps, IdeaBriefList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-5' },
  template: `
    <!-- En celular la hoja de la idea queda más abajo: aquí se repite para revisarla antes de enviar. -->
    <div class="hidden rounded-md border border-line bg-mist p-4 max-[1023px]:block"><bva-idea-brief-list [state]="api().state()" /></div>
    <div class="flex flex-col gap-3">
      <bva-button className="w-full" (click)="api().send()">{{ text.summary.send }}</bva-button>
      <bva-button variant="secondary" className="w-full" (click)="api().actions.goTo(0)">{{ text.summary.edit }}</bva-button>
    </div>
    <div class="rounded-md border border-line p-4"><bva-journey-steps [compact]="true" /></div>
  `,
})
export class IdeaSummaryStep {
  readonly api = input.required<CustomIdeaApi>()
  protected readonly text = customIdea
}
