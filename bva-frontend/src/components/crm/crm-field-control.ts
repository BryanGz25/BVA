import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { Field } from '../ui/field'
import { FIELD_INPUT_CLASS } from '../ui/formClasses'
import { useCrmOptions } from '../../hooks/useCrmOptions'
import { crm } from '../../content/es'
import type { CrmField, CrmLine, CrmValues } from '../../utils/crm'
import { CrmCustomerField } from './crm-customer-field'
import { CrmLinesField } from './crm-lines-field'

const INPUT_TYPE: Partial<Record<CrmField['type'], string>> = {
  email: 'email', tel: 'tel', int: 'number', money: 'number', date: 'date', datetime: 'datetime-local',
}

/** Un campo de formulario según su tipo. */
@Component({
  selector: 'bva-crm-field-control',
  imports: [Field, CrmCustomerField, CrmLinesField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (field().type === 'customer') {
      <bva-crm-customer-field [id]="id()" [label]="field().label" [values]="values()" (changed)="changed.emit($event)" />
    } @else if (field().type === 'lines') {
      <bva-crm-lines-field [id]="id()" [label]="field().label" [lines]="lines()" (changed)="changed.emit([field().name, $event])" />
    } @else {
      <bva-field [id]="id()" [label]="field().label">
        @if (field().type === 'select' || field().type === 'boolean') {
          <select [id]="id()" [attr.name]="field().name" [required]="!!field().required" (change)="changed.emit([field().name, $any($event.target).value])" [class]="inputClass">
            <option value="" [selected]="value() === ''">{{ field().required ? text.choose : text.none }}</option>
            @for (o of choices(); track o.value) {
              <option [value]="o.value" [selected]="value() === o.value">{{ o.label }}</option>
            }
          </select>
        } @else if (field().type === 'textarea') {
          <textarea [id]="id()" [attr.name]="field().name" [required]="!!field().required" rows="3" [value]="value()" (input)="changed.emit([field().name, $any($event.target).value])" [class]="inputClass"></textarea>
        } @else {
          <input
            [id]="id()"
            [attr.name]="field().name"
            [required]="!!field().required"
            [type]="inputType()"
            [attr.step]="field().type === 'money' ? '0.01' : field().type === 'int' ? '1' : null"
            [value]="value()"
            (input)="changed.emit([field().name, $any($event.target).value])"
            [class]="inputClass"
          />
        }
      </bva-field>
    }
  `,
})
export class CrmFieldControl {
  readonly id = input.required<string>()
  readonly field = input.required<CrmField>()
  readonly values = input.required<CrmValues>()
  readonly changed = output<[string, string | CrmLine[]]>()
  protected readonly text = crm
  protected readonly inputClass = FIELD_INPUT_CLASS
  private readonly options = useCrmOptions(() => this.field())
  protected readonly lines = computed(() => (this.values()[this.field().name] as CrmLine[]) ?? [])
  protected readonly value = computed(() => {
    const raw = this.values()[this.field().name]
    return typeof raw === 'string' ? raw : ''
  })
  protected readonly inputType = computed(() => INPUT_TYPE[this.field().type] ?? 'text')
  protected readonly choices = computed(() =>
    this.field().type === 'boolean' ? [{ value: 'true', label: crm.yes }, { value: 'false', label: crm.no }] : this.options(),
  )
}
