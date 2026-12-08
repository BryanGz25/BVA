import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { Field } from '../ui/field'
import { FIELD_INPUT_CLASS } from '../ui/formClasses'
import { useUid } from '../../hooks/useUid'
import { crm } from '../../content/es'
import { valueLabel, type CrmResource } from '../../utils/crm'
import type { CrmResourceState } from '../../hooks/useCrmResource'
import { PRIMARY_BUTTON, SMALL_BUTTON } from './crmClasses'

/** Búsqueda, filtros, exportación y botón de alta de una lista. */
@Component({
  selector: 'bva-crm-toolbar',
  imports: [Field],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-3' },
  template: `
    <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      @if (resource().search) {
        <bva-field [id]="uid + '-q'" [label]="text.search">
          <input [id]="uid + '-q'" type="search" [value]="state().search()" (input)="state().search.set($any($event.target).value)" [class]="inputClass" />
        </bva-field>
      }
      @if (resource().statuses; as statuses) {
        <bva-field [id]="uid + '-status'" [label]="text.status">
          <select [id]="uid + '-status'" (change)="state().filter('status', $any($event.target).value)" [class]="inputClass">
            <option value="" [selected]="state().filters().status === ''">{{ text.all }}</option>
            @for (s of statuses; track s) {
              <option [value]="s" [selected]="state().filters().status === s">{{ label(s) }}</option>
            }
          </select>
        </bva-field>
      }
      @if (resource().dates) {
        <bva-field [id]="uid + '-from'" [label]="text.from">
          <input [id]="uid + '-from'" type="date" [value]="state().filters().from" (input)="state().filter('from', $any($event.target).value)" [class]="inputClass" />
        </bva-field>
        <bva-field [id]="uid + '-to'" [label]="text.to">
          <input [id]="uid + '-to'" type="date" [value]="state().filters().to" (input)="state().filter('to', $any($event.target).value)" [class]="inputClass" />
        </bva-field>
      }
    </div>
    <div class="flex flex-wrap gap-2">
      @if (resource().create && canCreate()) {
        <button type="button" (click)="state().show({ type: 'create' })" [class]="primary">{{ add() }}</button>
      }
      @if (resource().csv) {
        <button type="button" (click)="state().exportCsv()" [disabled]="state().exporting()" [class]="small">{{ state().exporting() ? text.exporting : text.exportCsv }}</button>
      }
    </div>
  `,
})
export class CrmToolbar {
  readonly resource = input.required<CrmResource>()
  readonly state = input.required<CrmResourceState>()
  readonly canCreate = input.required<boolean>()
  protected readonly uid = useUid('crm')
  protected readonly text = crm
  protected readonly inputClass = FIELD_INPUT_CLASS
  protected readonly primary = PRIMARY_BUTTON
  protected readonly small = SMALL_BUTTON
  protected readonly add = computed(() => crm.resources[this.resource().key].add)
  protected readonly label = (value: string) => valueLabel(value, this.resource().labels)
}
