import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { TextInput } from '../../ui/text-input'
import { blankPreview } from '../../../content/es'
import { PREVIEW_LIMITS } from '../../../config/blankPreview'
import type { Draft } from '../../../utils/blankPreview'
import type { StepActions } from './step-types'

const { fields } = blankPreview
const INPUT_CLASS =
  'min-h-11 w-full min-w-0 rounded-sm border border-muted-on-dark bg-white px-3 py-2 text-[0.95rem] text-ink hover:border-ink focus-visible:border-blue aria-invalid:border-error'

/** Paso 5: productos o servicios con su precio (de uno a seis). */
@Component({
  selector: 'bva-step-items',
  imports: [TextInput],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-5' },
  template: `
    <bva-text-input id="pv-items-title" name="itemsTitle" [label]="fields.itemsTitle" [value]="draft().itemsTitle" (valueChange)="actions().setField('itemsTitle', $event)" />
    <ul class="m-0 flex list-none flex-col gap-3 p-0">
      @for (item of draft().items; track $index; let index = $index) {
        @let n = index + 1;
        <li class="grid animate-[rise_320ms_var(--ease-brand)_both] grid-cols-[minmax(0,1fr)_8.5rem_auto] items-center gap-2 max-[420px]:grid-cols-[minmax(0,1fr)_auto]">
          <input [attr.aria-label]="fields.itemName(n)" [placeholder]="fields.itemName(n)" [value]="item.name" [attr.aria-invalid]="!!error() && !item.name.trim()" (input)="actions().setItem(index, { name: val($event) })" [class]="inputClass" />
          <input [attr.aria-label]="fields.itemPrice(n)" placeholder="₡0" [value]="item.price" (input)="actions().setItem(index, { price: val($event) })" [class]="inputClass + ' max-[420px]:order-3 max-[420px]:col-span-2'" />
          <button
            type="button"
            (click)="actions().removeItem(index)"
            [disabled]="draft().items.length <= 1"
            [attr.aria-label]="fields.removeItem(item.name)"
            class="grid size-11 cursor-pointer place-items-center rounded-sm text-[1.25rem] text-muted transition-colors hover:bg-mist hover:text-error disabled:cursor-not-allowed disabled:opacity-30"
          ><span aria-hidden="true">×</span></button>
        </li>
      }
    </ul>
    <button
      type="button"
      (click)="actions().addItem()"
      [disabled]="full()"
      class="min-h-11 cursor-pointer rounded-md border border-dashed border-muted-on-dark text-[0.9rem] font-semibold text-ink transition-colors hover:border-ink hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
    >+ {{ fields.addItem }} ({{ draft().items.length }}/{{ max }})</button>
  `,
})
export class StepItems {
  readonly draft = input.required<Draft>()
  readonly actions = input.required<StepActions>()
  readonly error = input<string | null>(null)
  protected readonly fields = fields
  protected readonly inputClass = INPUT_CLASS
  protected readonly max = PREVIEW_LIMITS.maxItems
  protected readonly full = computed(() => this.draft().items.length >= PREVIEW_LIMITS.maxItems)
  protected val(event: Event) {
    return (event.target as HTMLInputElement).value
  }
}
