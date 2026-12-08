import { ChangeDetectionStrategy, Component, ElementRef, computed, input, output, viewChild } from '@angular/core'
import { Button } from '../ui/button'
import { JourneySteps } from '../ui/journey-steps'
import { useCopy } from '../../hooks/useCopy'
import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import { PATHS } from '../../routing/paths'
import { contact } from '../../content/es'
import type { TrackingPrefill } from '../../services/trackingService'

/**
 * Lo que ve la persona al enviar: confirmación, su código de seguimiento para copiar y el camino
 * que sigue su solicitud. El botón de seguimiento lleva el código y el correo ya escritos.
 */
@Component({
  selector: 'bva-contact-success',
  imports: [Button, JourneySteps],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'status',
    class: 'flex flex-col gap-6 rounded-lg bg-white p-[clamp(1.5rem,4vw,3rem)] text-ink animate-[rise_520ms_var(--ease-brand)_both]',
  },
  template: `
    <div class="flex flex-col gap-2">
      <span aria-hidden="true" class="grid size-12 place-items-center rounded-full bg-success text-[1.4rem] font-bold text-white">✓</span>
      <h2 #title tabindex="-1" class="scroll-mt-[calc(var(--spacing-header)+2rem)] text-[1.6rem] outline-none">{{ text.title }}</h2>
      <p class="text-muted">{{ text.text(email()) }}</p>
    </div>

    @if (trackingCode()) {
      <div class="flex flex-col gap-3 rounded-md border-2 border-dashed border-blue bg-mist p-5">
        <span class="text-[0.75rem] font-semibold tracking-[0.12em] text-muted uppercase">{{ text.codeLabel }}</span>
        <div class="flex flex-wrap items-center gap-3">
          <span class="font-mono text-[1.4rem] font-bold tracking-wider break-all">{{ trackingCode() }}</span>
          <button
            type="button"
            (click)="clipboard.copy()"
            class="inline-flex min-h-10 cursor-pointer items-center rounded-md border border-line bg-white px-3 text-[0.85rem] font-semibold hover:bg-white/60"
          >
            {{ clipboard.copied() ? '✓ ' + text.copied : text.copy }}
          </button>
        </div>
        <p class="text-[0.875rem] text-muted">{{ text.codeHelp }}</p>
        <span aria-live="polite" class="sr-only">{{ clipboard.copied() ? text.copied : '' }}</span>
      </div>
    }

    <bva-journey-steps [current]="1" />

    <div class="flex flex-wrap gap-3">
      @if (trackingCode()) {
        <bva-button [to]="tracking" [state]="prefill()">{{ text.track }}</bva-button>
      }
      <bva-button variant="secondary" (click)="another.emit()">{{ text.another }}</bva-button>
    </div>
  `,
})
export class ContactSuccess {
  readonly trackingCode = input.required<string | null>()
  readonly email = input.required<string>()
  readonly another = output<void>()
  private readonly title = viewChild.required<ElementRef<HTMLHeadingElement>>('title')
  protected readonly text = contact.success
  protected readonly tracking = PATHS.tracking
  protected readonly clipboard = useCopy(() => this.trackingCode() ?? '')
  protected readonly prefill = computed<TrackingPrefill>(() => ({
    tracking: { code: this.trackingCode() ?? '', email: this.email() },
  }))

  constructor() {
    useFocusOnMount(() => this.title().nativeElement)
  }
}
