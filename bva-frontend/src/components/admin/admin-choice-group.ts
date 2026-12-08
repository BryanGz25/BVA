import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'

const CHIP = 'min-h-10 cursor-pointer rounded-md border px-3 text-sm font-semibold transition-colors'

/** Grupo de opciones tipo ficha del alta de empresas: una o varias marcadas. */
@Component({
  selector: 'bva-admin-choice-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <fieldset>
      <legend class="mb-2 text-sm font-semibold">{{ legend() }}</legend>
      <div class="flex flex-wrap gap-2">
        @for (o of options(); track o.id) {
          <button type="button" [attr.aria-pressed]="isOn()(o.id)" (click)="picked.emit(o.id)" [class]="chip + ' ' + (isOn()(o.id) ? 'border-blue bg-blue text-white' : 'border-edge hover:border-fg')">{{ o.label }}</button>
        }
      </div>
      @if (error()) {
        <p role="alert" class="mt-2 text-sm text-error">{{ error() }}</p>
      }
    </fieldset>
  `,
})
export class AdminChoiceGroup {
  readonly legend = input.required<string>()
  readonly options = input.required<readonly { id: string; label: string }[]>()
  readonly isOn = input.required<(id: string) => boolean>()
  readonly error = input<string>()
  readonly picked = output<string>()
  protected readonly chip = CHIP
}
