import { ChangeDetectionStrategy, Component, input, model } from '@angular/core'
import { Field } from './field'
import { FIELD_INPUT_CLASS } from './formClasses'

/** Área de texto con etiqueta y error. */
@Component({
  selector: 'bva-text-area',
  imports: [Field],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.id]': 'null' },
  template: `
    <bva-field [id]="id()" [label]="label()" [error]="error()">
      <textarea
        [id]="id()"
        [name]="name()"
        [rows]="rows()"
        [value]="value()"
        [required]="required()"
        [attr.aria-invalid]="error() ? true : null"
        [attr.aria-describedby]="error() ? id() + '-error' : null"
        [class]="fieldClass + ' min-h-30 resize-y'"
        (input)="value.set($any($event.target).value)"
      ></textarea>
    </bva-field>
  `,
})
export class TextArea {
  readonly id = input.required<string>()
  readonly name = input.required<string>()
  readonly label = input.required<string>()
  readonly error = input<string>()
  readonly value = model('')
  readonly rows = input(4)
  readonly required = input(false)
  protected readonly fieldClass = FIELD_INPUT_CLASS
}
