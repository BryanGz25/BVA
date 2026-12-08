import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core'
import { Field } from './field'
import { FIELD_INPUT_CLASS } from './formClasses'

/** Campo de texto de una línea con etiqueta y error. `error` se anuncia al lector de pantalla. */
@Component({
  selector: 'bva-text-input',
  imports: [Field],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.id]': 'null' },
  template: `
    <bva-field [id]="id()" [label]="label()" [error]="error()">
      <input
        [id]="id()"
        [name]="name()"
        [type]="type()"
        [value]="value()"
        [required]="required()"
        [attr.autocomplete]="autocomplete()"
        [attr.maxlength]="maxlength()"
        [attr.inputmode]="inputmode()"
        [attr.placeholder]="placeholder()"
        [attr.min]="min()"
        [attr.max]="max()"
        [attr.step]="step()"
        [attr.autocapitalize]="autocapitalize()"
        [attr.spellcheck]="spellcheck()"
        [attr.aria-invalid]="error() ? true : null"
        [attr.aria-describedby]="error() ? id() + '-error' : null"
        [class]="fieldClass"
        (input)="value.set($any($event.target).value)"
        (blur)="blurred.emit()"
      />
    </bva-field>
  `,
})
export class TextInput {
  readonly id = input.required<string>()
  readonly name = input.required<string>()
  readonly label = input.required<string>()
  readonly error = input<string>()
  readonly value = model('')
  readonly type = input('text')
  readonly required = input(false)
  readonly autocomplete = input<string>()
  readonly maxlength = input<number>()
  readonly inputmode = input<string>()
  readonly placeholder = input<string>()
  readonly min = input<number | string>()
  readonly max = input<number | string>()
  readonly step = input<number | string>()
  readonly autocapitalize = input<string>()
  readonly spellcheck = input<boolean>()
  readonly blurred = output<void>()
  protected readonly fieldClass = FIELD_INPUT_CLASS
}
