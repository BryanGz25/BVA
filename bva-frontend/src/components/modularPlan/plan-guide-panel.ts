import { ChangeDetectionStrategy, Component, ElementRef, computed, input, viewChild } from '@angular/core'
import { StepTrack } from '../ui/step-track'
import { WizardActions } from '../ui/wizard-actions'
import { WizardFooter } from '../ui/wizard-footer'
import { TourOffer } from '../tour/tour-offer'
import { TourReplay } from '../tour/tour-replay'
import { GuidedTour } from '../tour/guided-tour'
import { MonthlyTotal } from './monthly-total'
import { PlanStepBusiness } from './steps/plan-step-business'
import { PlanStepPack } from './steps/plan-step-pack'
import { PlanStepModules } from './steps/plan-step-modules'
import { PlanStepBrand } from './steps/plan-step-brand'
import { PlanStepSummary } from './steps/plan-step-summary'
import { useFocusOnChange } from '../../hooks/useFocusOnChange'
import { useGuidedTour } from '../../hooks/useGuidedTour'
import { PLAN_LAST_STEP, canReachPlan } from '../../utils/modularPlan'
import { modularPlan, tour } from '../../content/es'
import type { ModularPlanApi } from '../../hooks/useModularPlan'
import type { LocalImage } from '../../hooks/useLocalImage'

const { steps, guide } = modularPlan

/**
 * Asistente del plan modular: progreso, paso actual, mensualidad siempre visible y una barra
 * fija con "Atrás" y "Siguiente".
 */
@Component({
  selector: 'bva-plan-guide-panel',
  imports: [StepTrack, WizardActions, WizardFooter, TourOffer, TourReplay, GuidedTour, MonthlyTotal, PlanStepBusiness, PlanStepPack, PlanStepModules, PlanStepBrand, PlanStepSummary],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6 rounded-lg border border-line bg-white p-6 shadow-[0_24px_60px_-30px_rgba(10,10,11,0.25)] max-[520px]:p-5' },
  template: `
    @if (offer()) {
      <bva-tour-offer [api]="guided" [inlineReplay]="true" />
    }
    <bva-guided-tour [api]="guided" />
    <div data-tour="pasos">
      <bva-step-track
        [steps]="steps"
        [step]="state().step"
        [reached]="state().reached"
        (goTo)="api().actions.goTo($event)"
        [canOpen]="canOpen"
        [progressLabel]="guide.progress(state().step + 1, steps.length)"
        [navLabel]="guide.stepsNav"
      >
        @if (!offer()) {
          <bva-tour-replay [api]="guided" [compact]="true" />
        }
      </bva-step-track>
    </div>

    @for (k of [current().id]; track k) {
      <div class="flex animate-[rise_420ms_var(--ease-brand)_both] flex-col gap-2">
        <h2 #title tabindex="-1" class="scroll-mt-[calc(var(--spacing-header)+1rem)] text-[1.6rem] outline-none max-[1023px]:scroll-mt-[calc(var(--spacing-header)+40svh+1.5rem)]">{{ current().title }}</h2>
        <p class="text-muted">{{ current().help }}</p>
      </div>
    }

    @if (state().business && api().stepId() !== 'plan') {
      <div data-tour="total"><bva-monthly-total [quote]="api().quote()" [count]="state().active.length" /></div>
    }

    @for (k of [current().id + '-body']; track k) {
      <div data-tour="paso" class="animate-[fade-in_300ms_ease-out_both]">
        @switch (api().stepId()) {
          @case ('negocio') { <bva-plan-step-business [api]="api()" /> }
          @case ('plantilla') { <bva-plan-step-pack [api]="api()" /> }
          @case ('modulos') { <bva-plan-step-modules [api]="api()" /> }
          @case ('marca') { <bva-plan-step-brand [api]="api()" [logo]="logo()" /> }
          @case ('plan') { <bva-plan-step-summary [api]="api()" /> }
        }
      </div>
    }

    <p class="flex gap-2.5 rounded-md bg-mist p-3.5 text-[0.875rem] leading-snug text-muted">
      <span aria-hidden="true" class="text-blue">●</span>
      <span>{{ current().tip }}</span>
    </p>

    <bva-wizard-footer [savedLabel]="guide.saved" [restartLabel]="guide.restart" (restart)="api().actions.reset()" tourTarget="guardado" />

    <bva-wizard-actions
      [backLabel]="guide.back"
      [nextLabel]="guide.next"
      (back)="api().actions.back()"
      (next)="api().actions.next()"
      [canBack]="state().step > 0"
      [showNext]="state().step < last"
      [error]="shownError()"
      errorId="plan-step-error"
      tourTarget="acciones"
    />
  `,
})
export class PlanGuidePanel {
  readonly api = input.required<ModularPlanApi>()
  readonly logo = input.required<LocalImage>()

  protected readonly steps = steps
  protected readonly guide = guide
  protected readonly last = PLAN_LAST_STEP
  protected readonly guided = useGuidedTour(tour.modular, 'bva:tour:pagina-modular')
  private readonly title = viewChild<ElementRef<HTMLHeadingElement>>('title')
  protected readonly state = computed(() => this.api().state())
  protected readonly current = computed(() => steps[this.state().step]!)
  protected readonly shownError = computed(() => (this.state().blocked ? this.api().error() : null))
  // La invitación solo tiene sentido al empezar; después queda el botón pequeño «¿Cómo funciona?».
  protected readonly offer = computed(() => this.guided.offerVisible() && this.state().step === 0)
  protected readonly canOpen = (i: number) => canReachPlan(i, this.api().state())

  constructor() {
    useFocusOnChange(() => this.title()?.nativeElement, () => this.state().step)
  }
}
