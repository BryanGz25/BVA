import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { pricing } from '../../content/es'
import type { BenefitView } from '../../utils/pricing'

/**
 * Beneficios del plan. Los del pago anual aparecen con candado en mensual y se "encienden"
 * con una animación al cambiar a anual.
 */
@Component({
  selector: 'bva-benefit-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-2.5' },
  template: `
    <p [class]="'text-[0.75rem] font-bold tracking-[0.12em] uppercase ' + (onDark() ? 'text-muted-on-dark' : 'text-muted')">{{ title() ?? text.benefitsTitle }}</p>
    <ul class="m-0 flex list-none flex-col gap-2 p-0">
      @for (b of benefits(); track b.id + '-' + b.unlocked) {
        <li [class]="'flex items-start gap-2.5 text-[0.9rem] leading-snug ' + (b.unlocked ? 'animate-fade-in' : 'opacity-55')">
          <span
            aria-hidden="true"
            [class]="
              'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[0.7rem] font-bold ' +
              (b.unlocked ? 'bg-success text-white' : onDark() ? 'bg-line-dark text-muted-on-dark' : 'bg-line text-muted')
            "
            >{{ b.unlocked ? '✓' : '🔒' }}</span
          >
          <span>
            {{ b.label }}
            @if (!b.unlocked) {
              <span [class]="'ml-1.5 text-[0.75rem] font-semibold ' + (onDark() ? 'text-blue-soft' : 'text-blue-strong')">· {{ text.lockedHint }}</span>
            }
          </span>
        </li>
      }
    </ul>
  `,
})
export class BenefitList {
  readonly benefits = input.required<readonly BenefitView[]>()
  readonly title = input<string>()
  readonly onDark = input(false)
  protected readonly text = pricing
}
