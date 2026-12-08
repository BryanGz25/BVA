import { ChangeDetectionStrategy, Component, ElementRef, computed, viewChild } from '@angular/core'
import { StepTrack } from '../ui/step-track'
import { WizardActions } from '../ui/wizard-actions'
import { WizardFooter } from '../ui/wizard-footer'
import { TourOffer } from '../tour/tour-offer'
import { TourReplay } from '../tour/tour-replay'
import { GuidedTour } from '../tour/guided-tour'
import { IdeaStepBody } from './idea-step-body'
import { IdeaBrief } from './idea-brief'
import { useCustomIdea } from '../../hooks/useCustomIdea'
import { useFocusOnChange } from '../../hooks/useFocusOnChange'
import { useGuidedTour } from '../../hooks/useGuidedTour'
import { IDEA_LAST_STEP, canReachIdea } from '../../utils/customIdea'
import { customIdea } from '../../content/es'

/**
 * Asistente «Construyamos su idea»: a la izquierda las cinco preguntas, a la derecha la hoja con
 * el resumen en vivo y la sugerencia del camino más simple. Mismo patrón que los otros asistentes.
 */
@Component({
  selector: 'bva-idea-builder',
  imports: [StepTrack, WizardActions, WizardFooter, TourOffer, TourReplay, GuidedTour, IdeaStepBody, IdeaBrief],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid grid-cols-[minmax(340px,520px)_minmax(0,1fr)] items-start gap-8 max-[1023px]:grid-cols-1' },
  template: `
    <div class="flex flex-col gap-6 rounded-lg border border-line bg-white p-6 shadow-[0_24px_60px_-30px_rgba(10,10,11,0.25)] max-[520px]:p-5">
      <bva-tour-offer [api]="guided" [inlineReplay]="true" />
      @defer (when guided.index() !== null) { <bva-guided-tour [api]="guided" /> }
      <div data-tour="pasos">
        <bva-step-track
          [steps]="text.steps"
          [step]="state().step"
          [reached]="state().reached"
          (goTo)="api.actions.goTo($event)"
          [canOpen]="canOpen"
          [progressLabel]="text.guide.progress(state().step + 1, text.steps.length)"
          [navLabel]="text.guide.stepsNav"
        >
          @if (!guided.offerVisible()) {
            <bva-tour-replay [api]="guided" [compact]="true" />
          }
        </bva-step-track>
      </div>
      <div data-tour="paso" class="flex flex-col gap-6">
        @for (k of [current().id]; track k) {
          <div class="flex animate-[rise_420ms_var(--ease-brand)_both] flex-col gap-2">
            <h2 #title tabindex="-1" class="scroll-mt-[calc(var(--spacing-header)+1rem)] text-[1.6rem] outline-none">{{ current().title }}</h2>
            <p class="text-muted">{{ current().help }}</p>
          </div>
        }
        @for (k of [current().id + '-body']; track k) {
          <div class="animate-[fade-in_300ms_ease-out_both]">
            <bva-idea-step-body [api]="api" [error]="state().step === 1 ? shownError() : null" />
          </div>
        }
      </div>
      <p class="flex gap-2.5 rounded-md bg-mist p-3.5 text-[0.875rem] leading-snug text-muted">
        <span aria-hidden="true" class="text-blue">●</span>
        <span>{{ current().tip }}</span>
      </p>
      <bva-wizard-footer [savedLabel]="text.guide.saved" [restartLabel]="text.guide.restart" (restart)="api.actions.reset()" tourTarget="guardado" />
      <bva-wizard-actions
        [backLabel]="text.guide.back"
        [nextLabel]="text.guide.next"
        (back)="api.actions.back()"
        (next)="api.actions.next()"
        [canBack]="state().step > 0"
        [showNext]="state().step < last"
        [error]="shownError()"
        errorId="idea-step-error"
        tourTarget="acciones"
      />
    </div>
    <div data-tour="vista" class="sticky top-[calc(var(--spacing-header)+1rem)] max-[1023px]:static"><bva-idea-brief [api]="api" /></div>
  `,
})
export class IdeaBuilder {
  protected readonly api = useCustomIdea()
  protected readonly text = customIdea
  protected readonly last = IDEA_LAST_STEP
  protected readonly guided = useGuidedTour(customIdea.tour, 'bva:tour:a-la-medida')
  private readonly title = viewChild<ElementRef<HTMLHeadingElement>>('title')
  protected readonly state = computed(() => this.api.state())
  protected readonly current = computed(() => customIdea.steps[this.state().step]!)
  protected readonly shownError = computed(() => (this.state().blocked ? this.api.error() : null))
  protected readonly canOpen = (i: number) => canReachIdea(i, this.api.state())

  constructor() {
    useFocusOnChange(() => this.title()?.nativeElement, () => this.state().step)
  }
}
