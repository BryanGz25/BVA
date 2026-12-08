import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { Button } from '../ui/button'
import { JourneySteps } from '../ui/journey-steps'
import { journeyStage } from '../../hooks/useTracking'
import { PATHS } from '../../routing/paths'
import { tracking } from '../../content/es'
import type { TrackedRequest } from '../../services/trackingService'

const DATE = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'long', year: 'numeric' })

/** Estado de una solicitud: qué es, en qué etapa va y qué sigue. */
@Component({
  selector: 'bva-tracking-result',
  imports: [Button, JourneySteps],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section aria-live="polite" class="flex animate-[rise_420ms_var(--ease-brand)_both] flex-col gap-6 rounded-lg border border-line bg-white p-6">
      <header class="flex flex-col gap-2">
        <span class="text-[0.75rem] font-semibold tracking-[0.12em] text-muted uppercase">{{ text.offerings[request().offering ?? 'none'] }}</span>
        <h2 class="font-mono text-[1.3rem] break-all">{{ text.resultTitle(request().code) }}</h2>
        <div class="flex flex-wrap items-center gap-3 text-[0.85rem] text-muted">
          <span [class]="'rounded-full px-3 py-1 font-semibold ' + (closed() ? 'bg-mist text-ink' : 'bg-[rgba(47,91,255,0.1)] text-blue-strong')">{{ status().label }}</span>
          <span>{{ text.sentOn(date(request().createdAt)) }}</span>
          <span>{{ text.updatedOn(date(request().updatedAt)) }}</span>
        </div>
        <p class="text-muted">{{ status().text }}</p>
      </header>
      @if (closed()) {
        <bva-button [to]="contact" className="self-start">{{ text.newRequest }}</bva-button>
      } @else {
        <bva-journey-steps [current]="stage() ?? undefined" [withHeading]="false" />
      }
    </section>
  `,
})
export class TrackingResult {
  readonly request = input.required<TrackedRequest>()
  protected readonly text = tracking
  protected readonly contact = PATHS.contact
  protected readonly stage = computed(() => journeyStage(this.request().status))
  protected readonly closed = computed(() => this.stage() === null)
  protected readonly status = computed(() => tracking.statuses[this.request().status])
  protected date(iso: string) {
    return DATE.format(new Date(iso))
  }
}
