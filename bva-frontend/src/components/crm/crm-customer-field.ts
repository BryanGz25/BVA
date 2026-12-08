import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { Field } from '../ui/field'
import { FIELD_INPUT_CLASS } from '../ui/formClasses'
import { useCustomerLookup } from '../../hooks/useCrmOptions'
import { crm } from '../../content/es'
import type { CrmValues } from '../../utils/crm'

const text = crm.customerField

/** Elegir un cliente existente (con búsqueda) o escribir los datos de uno nuevo. */
@Component({
  selector: 'bva-crm-customer-field',
  imports: [Field],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'm-0 grid gap-3 border-0 p-0 sm:col-span-2 sm:grid-cols-2' },
  template: `
    <bva-field [id]="id() + '-search'" [label]="text.search">
      <input [id]="id() + '-search'" type="search" [value]="lookup.search()" (input)="lookup.search.set($any($event.target).value)" [class]="inputClass" />
    </bva-field>
    <bva-field [id]="id()" [label]="label()">
      <select [id]="id()" (change)="changed.emit(['customerId', $any($event.target).value])" [class]="inputClass">
        <option value="" [selected]="selected() === ''">{{ choose }}</option>
        <option value="new" [selected]="selected() === 'new'">{{ text.new }}</option>
        @for (c of lookup.customers(); track c.id) {
          <option [value]="'' + c.id" [selected]="selected() === '' + c.id">{{ c['fullName'] }}{{ c['email'] ? ' · ' + c['email'] : '' }}</option>
        }
      </select>
    </bva-field>
    @if (selected() === 'new') {
      @for (field of newFields; track field.name) {
        <bva-field [id]="id() + '-' + field.name" [label]="field.label">
          <input [id]="id() + '-' + field.name" [type]="field.type" [value]="read(field.name)" (input)="changed.emit([field.name, $any($event.target).value])" [class]="inputClass" />
        </bva-field>
      }
    }
  `,
})
export class CrmCustomerField {
  readonly id = input.required<string>()
  readonly label = input.required<string>()
  readonly values = input.required<CrmValues>()
  readonly changed = output<[string, string]>()
  protected readonly text = text
  protected readonly choose = crm.choose
  protected readonly inputClass = FIELD_INPUT_CLASS
  protected readonly lookup = useCustomerLookup()
  protected readonly newFields = [
    { name: 'customer.fullName', label: text.name, type: 'text' },
    { name: 'customer.email', label: text.email, type: 'email' },
    { name: 'customer.phone', label: text.phone, type: 'tel' },
  ]
  protected readonly read = (key: string) => (typeof this.values()[key] === 'string' ? (this.values()[key] as string) : '')
  protected readonly selected = () => this.read('customerId')
}
