import { ChangeDetectionStrategy, Component, ElementRef, computed, input, viewChild } from '@angular/core'
import { StepTrack } from '../ui/step-track'
import { WizardActions } from '../ui/wizard-actions'
import { WizardFooter } from '../ui/wizard-footer'
import { TourOffer } from '../tour/tour-offer'
import { TourReplay } from '../tour/tour-replay'
import { GuidedTour } from '../tour/guided-tour'
import { StepBody, type PreviewImages } from './step-body'
import { PlanPriceLine } from './plan-price-line'
import { useFocusOnChange } from '../../hooks/useFocusOnChange'
import { useGuidedTour } from '../../hooks/useGuidedTour'
import { LAST_STEP, canReach } from '../../utils/blankPreview'
import { blankPreview, tour } from '../../content/es'
import type { BlankPreviewApi } from '../../hooks/useBlankPreview'

const { steps, guide } = blankPreview

/**
 * Panel del asistente: progreso, instrucción del paso, controles y una barra fija con
 * "Atrás" y "Siguiente". Al cambiar de paso el foco va al título (teclado y lector de pantalla).
 */
@Component({
  selector: 'bva-guide-panel',
  imports: [StepTrack, WizardActions, WizardFooter, TourOffer, TourReplay, GuidedTour, StepBody, PlanPriceLine],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6 rounded-lg border border-line bg-white p-6 shadow-[0_24px_60px_-30px_rgba(10,10,11,0.25)] max-[520px]:p-5' },
  template: `
    @if (offer()) {
      <bva-tour-offer [api]="guided" [inlineReplay]="true" />
    }
    @defer (when guided.index() !== null) { <bva-guided-tour [api]="guided" /> }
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
    @if (state().step < last) {
      <bva-plan-price-line [draft]="state().draft" [canSeePlans]="canReach(last)" (seePlans)="api().actions.goTo(last)" />
    }

    <div data-tour="paso" class="flex flex-col gap-6">
      @for (k of [current().id]; track k) {
        <div class="flex animate-[rise_420ms_var(--ease-brand)_both] flex-col gap-2">
          <h2 #title tabindex="-1" class="scroll-mt-[calc(var(--spacing-header)+1rem)] text-[1.6rem] outline-none max-[1023px]:scroll-mt-[calc(var(--spacing-header)+40svh+1.5rem)]">{{ current().title }}</h2>
          <p class="text-muted">{{ current().help }}</p>
        </div>
      }
      @for (k of [current().id + '-body']; track k) {
        <div class="animate-[fade-in_300ms_ease-out_both]">
          <bva-step-body [api]="api()" [images]="images()" [error]="shownError()" />
        </div>
      }
    </div>

    <p class="flex gap-2.5 rounded-md bg-mist p-3.5 text-[0.875rem] leading-snug text-muted">
      <span aria-hidden="true" class="text-blue">●</span>
      <span>{{ current().tip }}</span>
    </p>

    <bva-wizard-footer [savedLabel]="guide.saved" [restartLabel]="guide.restart" (restart)="api().actions.reset()" tourTarget="guardado" />

    @if (!publishing()) {
      <bva-wizard-actions
        [backLabel]="guide.back"
        [nextLabel]="guide.next"
        (back)="api().actions.back()"
        (next)="api().actions.next()"
        [canBack]="state().step > 0"
        [showNext]="state().step < last"
        [error]="shownError()"
        errorId="pv-step-error"
        tourTarget="acciones"
      />
    }
  `,
})
export class GuidePanel {
  readonly api = input.required<BlankPreviewApi>()
  readonly images = input.required<PreviewImages>()

  protected readonly steps = steps
  protected readonly guide = guide
  protected readonly last = LAST_STEP
  protected readonly guided = useGuidedTour(tour.blank, 'bva:tour:pagina-blanca')
  private readonly title = viewChild<ElementRef<HTMLHeadingElement>>('title')
  protected readonly state = computed(() => this.api().state())
  protected readonly current = computed(() => steps[this.state().step]!)
  protected readonly shownError = computed(() => (this.state().blocked ? this.api().error() : null))
  protected readonly publishing = computed(() => this.state().step === LAST_STEP && this.state().publish !== 'idle')
  // La invitación solo tiene sentido al empezar; después queda el botón pequeño «¿Cómo funciona?».
  protected readonly offer = computed(() => this.guided.offerVisible() && this.state().step === 0)
  protected readonly canOpen = (i: number) => canReach(i, this.api().state())

  constructor() {
    useFocusOnChange(() => this.title()?.nativeElement, () => this.state().step)
  }
  protected canReach(step: number) {
    return canReach(step, this.state())
  }
}
