import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { TextInput } from '../../ui/text-input'
import { TextArea } from '../../ui/text-area'
import { StringList } from './string-list'
import { BLOCKS, type EditableBlockId } from '../../../config/blocks'
import { blankListItem, editListItem, removeListItem } from '../../../utils/blocks'
import { blocks as text } from '../../../content/es'

type Row = Record<string, string>

/**
 * Editor genérico de un bloque: dibuja sus campos a partir del registro (config/blocks.ts).
 * Un bloque nuevo con campos de texto o listas no necesita un editor propio.
 */
@Component({
  selector: 'bva-block-editor',
  imports: [TextInput, TextArea, StringList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @let e = editor();
    @if (e.kind === 'record') {
      <div class="flex flex-col gap-4">
        @for (f of e.fields; track f.key) {
          @if (f.multiline) {
            <bva-text-area [id]="'blk-' + id() + '-' + f.key" [name]="f.key" [label]="labels()[f.key] ?? f.key" [value]="str(record()[f.key])" [rows]="3" (valueChange)="patch(f.key, $event)" />
          } @else {
            <bva-text-input [id]="'blk-' + id() + '-' + f.key" [name]="f.key" [label]="labels()[f.key] ?? f.key" [value]="str(record()[f.key])" [maxlength]="f.max" (valueChange)="patch(f.key, $event)" />
          }
        }
        @if (e.strings; as s) {
          <bva-string-list
            [idPrefix]="'blk-' + id() + '-' + s.key"
            [label]="labels()[s.key] ?? s.key"
            [items]="strings(s.key)"
            [max]="s.maxItems"
            [min]="0"
            (changed)="patch(s.key, $event)"
          />
        }
      </div>
    } @else if (e.kind === 'strings') {
      <bva-string-list [idPrefix]="'blk-' + id()" [label]="labels()['caption'] ?? text.item(1)" [items]="asStrings()" [max]="e.maxItems" [min]="e.minItems" (changed)="changed.emit($event)" />
    } @else if (e.kind === 'list') {
      <div class="flex flex-col gap-3">
        @for (row of rows(); track $index; let i = $index) {
          <fieldset class="m-0 flex flex-col gap-3 rounded-md border border-line bg-white p-3.5">
            <legend class="px-1 text-[0.8rem] font-semibold text-muted">{{ text.item(i + 1) }}</legend>
            @for (f of e.fields; track f.key) {
              @if (f.multiline) {
                <bva-text-area [id]="'blk-' + id() + '-' + i + '-' + f.key" [name]="f.key" [label]="labels()[f.key] ?? f.key" [value]="row[f.key] ?? ''" [rows]="3" (valueChange)="changed.emit(editItem(i, f.key, $event))" />
              } @else {
                <bva-text-input [id]="'blk-' + id() + '-' + i + '-' + f.key" [name]="f.key" [label]="labels()[f.key] ?? f.key" [value]="row[f.key] ?? ''" [maxlength]="f.max" (valueChange)="changed.emit(editItem(i, f.key, $event))" />
              }
            }
            <button
              type="button"
              (click)="changed.emit(removeItem(i))"
              [disabled]="rows().length <= e.minItems"
              class="cursor-pointer self-end rounded-sm px-2 py-1 text-[0.8rem] font-semibold text-error hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40"
            >{{ text.remove(i + 1) }}</button>
          </fieldset>
        }
        <button
          type="button"
          (click)="changed.emit([...rows(), newItem()])"
          [disabled]="rows().length >= e.maxItems"
          class="min-h-11 cursor-pointer rounded-md border border-dashed border-muted-on-dark text-[0.9rem] font-semibold hover:border-ink hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
        >+ {{ text.add }} ({{ text.limit(rows().length, e.maxItems) }})</button>
      </div>
    }
  `,
})
export class BlockEditor {
  readonly id = input.required<EditableBlockId>()
  /** Contenido actual del bloque (propio o del rubro). */
  readonly value = input<unknown>()
  readonly changed = output<unknown>()
  protected readonly text = text
  protected readonly editor = computed(() => BLOCKS[this.id()].editor)
  protected readonly labels = computed(() => {
    const item = text.items[this.id()]
    return ('fields' in item ? item.fields : {}) as Record<string, string>
  })
  protected readonly record = computed(() => (this.value() ?? {}) as Record<string, unknown>)
  protected readonly rows = computed(() => (this.value() as Row[] | undefined) ?? [])
  protected readonly asStrings = computed(() => (this.value() as string[] | undefined) ?? [])
  protected patch(key: string, value: unknown) {
    this.changed.emit({ ...this.record(), [key]: value })
  }
  protected str(value: unknown) {
    return String(value ?? '')
  }
  protected strings(key: string) {
    return (this.record()[key] as string[] | undefined) ?? []
  }
  protected editItem(i: number, key: string, value: string) {
    return editListItem(this.rows(), i, key, value)
  }
  protected removeItem(i: number) {
    return removeListItem(this.rows(), i)
  }
  protected newItem() {
    return blankListItem(this.id())
  }
}
