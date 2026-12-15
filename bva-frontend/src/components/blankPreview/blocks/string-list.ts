import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { blankListItem, editListItem, removeListItem } from '../../../utils/blocks'
import { blocks } from '../../../content/es'

const INPUT =
  'min-h-11 w-full min-w-0 rounded-sm border border-muted-on-dark bg-white px-3 py-2 text-[0.95rem] text-ink hover:border-ink focus-visible:border-blue'

/** Lista de frases cortas (puntos fuertes, leyendas de fotos) con agregar y quitar. */
@Component({
  selector: 'bva-string-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <fieldset class="m-0 flex flex-col gap-2 border-0 p-0">
      <legend class="mb-1 text-[0.9rem] font-semibold">{{ label() }}</legend>
      @for (value of items(); track $index; let i = $index) {
        <div class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <input [id]="idPrefix() + '-' + i" [attr.aria-label]="label() + ' ' + (i + 1)" [value]="value" (input)="changed.emit(edit(i, $event))" [class]="inputClass" />
          <button
            type="button"
            (click)="changed.emit(remove(i))"
            [disabled]="items().length <= min()"
            [attr.aria-label]="text.remove(i + 1)"
            class="grid size-11 cursor-pointer place-items-center rounded-sm text-[1.25rem] text-muted hover:bg-mist hover:text-error disabled:cursor-not-allowed disabled:opacity-30"
          ><span aria-hidden="true">×</span></button>
        </div>
      }
      <button
        type="button"
        (click)="changed.emit(add())"
        [disabled]="items().length >= max()"
        class="min-h-10 cursor-pointer rounded-md border border-dashed border-muted-on-dark text-[0.85rem] font-semibold hover:border-ink hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
      >+ {{ text.add }} ({{ text.limit(items().length, max()) }})</button>
    </fieldset>
  `,
})
export class StringList {
  readonly idPrefix = input.required<string>()
  readonly label = input.required<string>()
  readonly items = input.required<readonly string[]>()
  readonly min = input.required<number>()
  readonly max = input.required<number>()
  readonly changed = output<string[]>()
  protected readonly text = blocks
  protected readonly inputClass = INPUT
  protected edit(i: number, event: Event) {
    return editListItem(this.items(), i, null, (event.target as HTMLInputElement).value) as string[]
  }
  protected remove(i: number) {
    return removeListItem(this.items(), i) as string[]
  }
  protected add() {
    return [...this.items(), String(blankListItem('gallery'))]
  }
}
