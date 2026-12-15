import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { journey } from '../../content/es'

/**
 * Camino del servicio, de la solicitud al acompañamiento mensual. Con `current` marca las
 * etapas completadas y la actual (en /seguimiento).
 */
@Component({
  selector: 'bva-journey-steps',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4', role: 'region', '[attr.aria-label]': 'text.title' },
  template: `
    @if (withHeading()) {
      <div class="flex flex-col gap-1">
        <h3 class="font-display text-[1.1rem] font-bold">{{ text.title }}</h3>
        @if (!compact()) {
          <p class="text-[0.9rem] text-muted">{{ text.lead }}</p>
        }
      </div>
    }
    <ol class="m-0 flex list-none flex-col p-0">
      @for (step of text.steps; track step.id; let i = $index; let last = $last) {
        @let now = current() === i;
        @let done = current() !== undefined && i < (current() ?? 0);
        <li class="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3" [attr.aria-current]="now ? 'step' : null">
          <div class="flex flex-col items-center">
            <span
              [class]="
                'grid size-8 shrink-0 place-items-center rounded-full border-2 text-[0.8rem] font-bold ' +
                (done
                  ? 'border-success bg-success text-white'
                  : now
                    ? 'border-blue bg-blue text-white ring-4 ring-[rgba(47,91,255,0.18)]'
                    : 'border-line bg-white text-muted')
              "
              >{{ done ? '✓' : i + 1 }}</span
            >
            @if (!last) {
              <span aria-hidden="true" [class]="'w-0.5 flex-1 ' + (done ? 'bg-success' : 'bg-line')"></span>
            }
          </div>
          <div [class]="'flex flex-col gap-0.5 ' + (!last ? 'pb-4' : '')">
            <p class="flex flex-wrap items-center gap-x-2 font-semibold leading-snug">
              {{ step.title }}
              @if (now) {
                <span class="rounded-full bg-[rgba(47,91,255,0.1)] px-2 py-0.5 text-[0.7rem] font-semibold text-blue-strong">{{ text.now }}</span>
              }
              @if (done) {
                <span class="sr-only">({{ text.done }})</span>
              }
            </p>
            <p class="text-[0.8rem] font-semibold text-muted">{{ step.when }}</p>
            @if (!compact()) {
              <p class="text-[0.875rem] leading-snug text-muted">{{ step.text }}</p>
            }
          </div>
        </li>
      }
    </ol>
  `,
})
export class JourneySteps {
  /** Etapa actual (0 = recibida). Sin valor, se muestra el camino completo sin marcar avance. */
  readonly current = input<number>()
  /** Compacta: solo título y cuándo (para el último paso de los asistentes). */
  readonly compact = input(false)
  /** Muestra el título y la introducción de la sección. */
  readonly withHeading = input(true)
  protected readonly text = journey
}
