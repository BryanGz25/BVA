import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { Button } from '../../ui/button'
import { BlankPlanPicker } from '../../pricing/blank-plan-picker'
import { JourneySteps } from '../../ui/journey-steps'
import { blankPreview } from '../../../content/es'
import { siteAddress, type Draft, type PublishState } from '../../../utils/blankPreview'
import type { StepActions } from './step-types'

/** Paso 7: elige plan y forma de pago, publica la simulación y pasa a contacto con todo escrito. */
@Component({
  selector: 'bva-step-publish',
  imports: [Button, BlankPlanPicker, JourneySteps],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (publishState() === 'done') {
      <div class="flex animate-[rise_520ms_var(--ease-brand)_both] flex-col gap-5 rounded-md border border-[rgba(15,118,110,0.35)] bg-[rgba(15,118,110,0.06)] p-5" role="status">
        <p class="font-display text-[1.35rem] font-bold">{{ text.doneTitle }}</p>
        <p class="text-muted">{{ text.doneText }}</p>
        <div class="flex flex-col gap-1">
          <span class="text-[0.75rem] font-semibold tracking-[0.12em] text-muted uppercase">{{ text.urlLabel }}</span>
          <span class="font-semibold break-all text-success">{{ address() }}</span>
        </div>
        <div class="flex flex-col gap-3">
          <bva-button className="w-full" (click)="want()()">{{ text.want }}</bva-button>
          <bva-button variant="secondary" className="w-full" (click)="actions().editAgain()">{{ text.keepEditing }}</bva-button>
        </div>
        <div class="rounded-md bg-white p-4"><bva-journey-steps [compact]="true" /></div>
      </div>
    } @else {
      <div class="flex flex-col gap-5">
        <bva-blank-plan-picker [plan]="draft().plan" [billing]="draft().billing" (planChange)="actions().setPlan($event)" (billingChange)="actions().setBilling($event)" />
        <bva-button className="w-full" [disabled]="publishing()" ariaDescribedby="pv-publish-status" (click)="publish()()">
          {{ publishing() ? text.stages[stage()] : text.button }}
        </bva-button>
        <div id="pv-publish-status" role="status" class="flex flex-col gap-2">
          @if (publishing()) {
            <div class="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
              <div class="h-full rounded-full bg-blue transition-[width] duration-900 ease-linear" [style.width.%]="((stage() + 1) / text.stages.length) * 100"></div>
            </div>
            <span class="sr-only">{{ text.stages[stage()] }}</span>
          }
        </div>
      </div>
    }
  `,
})
export class StepPublish {
  readonly draft = input.required<Draft>()
  readonly actions = input.required<StepActions>()
  readonly publishState = input.required<PublishState>()
  readonly stage = input.required<number>()
  readonly publish = input.required<() => void>()
  readonly want = input.required<() => void>()
  protected readonly text = blankPreview.publish
  protected readonly publishing = computed(() => this.publishState() === 'publishing')
  protected readonly address = computed(() => siteAddress(this.draft().name, this.draft().plan))
}
