import { ChangeDetectionStrategy, Component } from '@angular/core'
import { LucideCalendarClock } from '@lucide/angular'
import { Button } from '../ui/button'
import { PATHS } from '../../routing/paths'
import { financing } from '../../content/es'

/** Aviso de financiamiento: pago por meses según el proyecto y propuestas ajustadas al presupuesto. */
@Component({
  selector: 'bva-financing-note',
  imports: [LucideCalendarClock, Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'complementary',
    'aria-labelledby': 'financiamiento-title',
    class: 'flex flex-wrap items-center gap-x-6 gap-y-4 rounded-lg border border-blue/30 bg-[rgba(47,91,255,0.05)] p-6',
  },
  template: `
    <span aria-hidden="true" class="flex size-12 shrink-0 items-center justify-center rounded-full bg-blue text-white">
      <svg lucideCalendarClock class="size-6"></svg>
    </span>
    <div class="flex min-w-60 flex-1 flex-col gap-1">
      <h3 id="financiamiento-title" class="text-[1.15rem]">{{ text.title }}</h3>
      <p class="text-muted">{{ text.text }}</p>
    </div>
    <bva-button [to]="contact" variant="secondary">{{ text.cta }} →</bva-button>
  `,
})
export class FinancingNote {
  protected readonly text = financing
  protected readonly contact = PATHS.contact
}
