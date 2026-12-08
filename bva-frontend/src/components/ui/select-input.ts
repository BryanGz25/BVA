import { ChangeDetectionStrategy, Component, input, model } from '@angular/core'
import { Field } from './field'
import { FIELD_INPUT_CLASS } from './formClasses'

export type SelectOption = { value: string; label: string }

/** Lista desplegable con etiqueta, con el mismo estilo que los demás campos. */
@Component({
  selector: 'bva-select-input',
  imports: [Field],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.id]': 'null' },
  template: `
    <bva-field [id]="id()" [label]="label()">
      <select
        [id]="id()"
        [disabled]="disabled()"
        [class]="fieldClass + ' disabled:cursor-not-allowed disabled:bg-mist'"
        (change)="value.set($any($event.target).value)"
      >
        @for (option of options(); track option.value) {
          <option [value]="option.value" [selected]="option.value === value()">{{ option.label }}</option>
        }
      </select>
    </bva-field>
  `,
})
export class SelectInput {
  readonly id = input.required<string>()
  readonly label = input.required<string>()
  readonly value = model('')
  readonly options = input.required<readonly SelectOption[]>()
  readonly disabled = input(false)
  protected readonly fieldClass = FIELD_INPUT_CLASS
}
