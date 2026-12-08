import { ChangeDetectionStrategy, Component, input } from '@angular/core'

/** Etiqueta + control + mensaje de error, con el id enlazado para lectores de pantalla. */
@Component({
  selector: 'bva-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-2', '[attr.id]': 'null' },
  template: `
    <label [attr.for]="id()" class="text-[0.9rem] font-semibold">{{ label() }}</label>
    <ng-content />
    @if (error()) {
      <p [id]="id() + '-error'" class="text-[0.875rem] text-error">{{ error() }}</p>
    }
  `,
})
export class Field {
  readonly id = input.required<string>()
  readonly label = input.required<string>()
  readonly error = input<string>()
}
