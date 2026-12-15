import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { FIELD_INPUT_CLASS } from '../ui/formClasses'
import { useProductOptions } from '../../hooks/useCrmOptions'
import { crm } from '../../content/es'
import { money, type CrmLine } from '../../utils/crm'
import { SMALL_BUTTON } from './crmClasses'

/** Líneas de un pedido: producto y cantidad. El precio y el total los calcula el servidor. */
@Component({
  selector: 'bva-crm-lines-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'm-0 grid gap-3 border-0 p-0 sm:col-span-2' },
  template: `
    <p class="mb-2 text-[0.9rem] font-semibold">{{ label() }}</p>
    @for (line of lines(); track $index; let index = $index) {
      <div class="grid grid-cols-[minmax(0,1fr)_5.5rem] gap-2 sm:grid-cols-[minmax(0,1fr)_7rem_auto]">
        <select [id]="id() + '-' + index" [attr.aria-label]="text.product + ' ' + (index + 1)" (change)="update(index, { productId: $any($event.target).value })" [class]="inputClass">
          <option value="" [selected]="line.productId === ''">{{ choose }}</option>
          @for (p of products(); track p.id) {
            <option [value]="'' + p.id" [selected]="line.productId === '' + p.id">{{ p['name'] }} · {{ money(p['price']) }} · {{ text.stock(num(p['stock'])) }}</option>
          }
        </select>
        <input type="number" min="1" step="1" [attr.aria-label]="text.quantity + ' ' + (index + 1)" [value]="line.quantity" (input)="update(index, { quantity: $any($event.target).value })" [class]="inputClass" />
        @if (lines().length > 1) {
          <button type="button" (click)="changed.emit(remove(index))" [class]="small + ' col-span-2 sm:col-span-1'">{{ text.remove }}</button>
        }
      </div>
    }
    <button type="button" (click)="changed.emit(add())" [class]="small + ' justify-self-start'">{{ text.add }}</button>
  `,
})
export class CrmLinesField {
  readonly id = input.required<string>()
  readonly label = input.required<string>()
  readonly lines = input.required<CrmLine[]>()
  readonly changed = output<CrmLine[]>()
  protected readonly text = crm.lines
  protected readonly choose = crm.choose
  protected readonly inputClass = FIELD_INPUT_CLASS
  protected readonly small = SMALL_BUTTON
  protected readonly money = money
  protected readonly num = (v: unknown) => Number(v)
  protected readonly products = useProductOptions()
  protected update(index: number, patch: Partial<CrmLine>) {
    this.changed.emit(this.lines().map((line, i) => (i === index ? { ...line, ...patch } : line)))
  }
  protected remove = (index: number) => this.lines().filter((_, i) => i !== index)
  protected add = () => [...this.lines(), { productId: '', quantity: '1' }]
}
