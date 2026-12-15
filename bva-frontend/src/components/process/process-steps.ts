import { ChangeDetectionStrategy, Component, ElementRef, input, model, viewChildren } from '@angular/core'
import { useActiveStep } from '../../hooks/useActiveStep'
import { effect } from '@angular/core'

/**
 * Lista ordenada de pasos; el activo se resalta según el scroll. Cada paso muestra número, nombre
 * y descripción: el activo en pleno, el resto tenue.
 */
@Component({
  selector: 'bva-process-steps',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'list', class: 'm-0 mt-16 block list-none p-0' },
  template: `
    @for (step of steps(); track step.name; let index = $index) {
      <li
        #stepItem
        role="listitem"
        [class]="
          'grid grid-cols-[64px_minmax(0,1fr)] gap-4 border-t border-line-dark py-12 transition-opacity duration-400 ease-brand max-[860px]:opacity-100 motion-reduce:opacity-100 ' +
          (index === activeStep() ? 'opacity-100' : 'opacity-[0.45]')
        "
        [attr.aria-current]="index === activeStep() ? 'step' : null"
      >
        <span
          [class]="
            'pt-[0.45rem] font-display text-base font-bold transition-colors duration-400 ease-brand ' +
            (index === activeStep() ? 'text-blue-soft' : 'text-muted-on-dark')
          "
          aria-hidden="true"
          >{{ pad(index + 1) }}</span
        >
        <div>
          <h3 class="text-[clamp(1.5rem,2.6vw,2.125rem)] font-bold">{{ step.name }}</h3>
          <p class="mt-2 max-w-120 text-[1.0625rem] text-muted-on-dark">{{ step.text }}</p>
        </div>
      </li>
    }
  `,
})
export class ProcessSteps {
  readonly steps = input.required<readonly { name: string; text: string }[]>()
  /** Paso activo (el que está en el centro de la pantalla). */
  readonly activeStep = model(0)
  private readonly items = viewChildren<ElementRef<HTMLLIElement>>('stepItem')
  private readonly detected = useActiveStep(() => this.items().map((item) => item.nativeElement))

  constructor() {
    effect(() => this.activeStep.set(this.detected()))
  }

  protected pad(value: number) {
    return String(value).padStart(2, '0')
  }
}
