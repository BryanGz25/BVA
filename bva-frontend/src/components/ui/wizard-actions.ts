import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { Button } from './button'

/**
 * Barra de navegación del asistente, fija abajo mientras se recorre el panel: "Atrás" y
 * "Siguiente" siempre a la vista, en computadora y en celular, sin tener que bajar hasta el final.
 * El contenido proyectado va a la izquierda de «Siguiente» (por ejemplo, la mensualidad).
 */
@Component({
  selector: 'bva-wizard-actions',
  imports: [Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-tour]': 'tourTarget()',
    class:
      'sticky bottom-0 z-20 -mx-6 -mb-6 flex flex-col gap-2 rounded-b-lg border-t border-line bg-[rgba(255,255,255,0.94)] px-6 py-3 backdrop-blur-md max-[520px]:-mx-5 max-[520px]:-mb-5 max-[520px]:px-5',
  },
  template: `
    @if (error()) {
      <p [id]="errorId()" role="alert" class="text-[0.85rem] font-medium text-error animate-[fade-in_200ms_ease-out_both]">
        {{ error() }}
      </p>
    }
    <div class="flex items-center justify-between gap-3">
      @if (canBack()) {
        <bva-button variant="ghost" (click)="back.emit()">← {{ backLabel() }}</bva-button>
      } @else {
        <span></span>
      }
      <ng-content />
      @if (showNext()) {
        <bva-button (click)="next.emit()" [ariaDescribedby]="error() ? errorId() : undefined">{{ nextLabel() }} →</bva-button>
      }
    </div>
  `,
})
export class WizardActions {
  readonly backLabel = input.required<string>()
  readonly nextLabel = input.required<string>()
  readonly canBack = input.required<boolean>()
  /** Oculta "Siguiente" (último paso: sus acciones van dentro del paso). */
  readonly showNext = input.required<boolean>()
  /** Error del paso: se muestra en la barra para que no pase inadvertido. */
  readonly error = input<string | null>()
  readonly errorId = input.required<string>()
  /** Marca para el recorrido guiado (data-tour). */
  readonly tourTarget = input<string>()
  readonly back = output<void>()
  readonly next = output<void>()
}
