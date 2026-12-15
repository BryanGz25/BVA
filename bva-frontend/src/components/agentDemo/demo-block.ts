import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { DemoCards } from './demo-cards'
import { TONE_CLASSES, type DemoBlock } from '../../utils/agentLiveDemo'
import { agentLiveDemo as text } from '../../content/es'

type Of<K extends DemoBlock['kind']> = Extract<DemoBlock, { kind: K }>

/** Un bloque del resultado de un agente: dibuja el tipo que le toque (texto, chat, cifras, lista, tabla…). */
@Component({
  selector: 'bva-demo-block',
  imports: [DemoCards],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-2 text-sm' },
  template: `
    @switch (block().kind) {
      @case ('text') {
        @if (v.text(); as b) {
          @if (b.label) { <h4 class="m-0 text-xs font-semibold tracking-wide text-muted uppercase">{{ b.label }}</h4> }
          <p class="m-0 text-[0.95rem] leading-relaxed whitespace-pre-wrap">{{ b.text }}</p>
        }
      }
      @case ('notice') {
        @if (v.notice(); as b) { <p [class]="'m-0 rounded-md border px-3 py-2 font-semibold ' + tone[b.tone].box">{{ b.text }}</p> }
      }
      @case ('bubbles') {
        @if (v.bubbles(); as b) {
          <div class="grid gap-2.5 rounded-md bg-mist p-4">
            @for (bubble of b.bubbles; track $index) {
              <div [class]="'flex flex-col gap-1 ' + (bubble.from === 'empresa' ? 'items-end' : 'items-start')">
                <span class="text-[0.7rem] font-semibold text-muted">{{ bubble.from === 'empresa' ? labels.company : labels.client }}</span>
                <p [class]="'m-0 max-w-[85%] rounded-lg px-3.5 py-2.5 leading-snug whitespace-pre-wrap ' + (bubble.from === 'empresa' ? 'rounded-tr-none bg-blue text-white' : 'rounded-tl-none border border-line bg-white')">{{ bubble.text }}</p>
              </div>
            }
          </div>
        }
      }
      @case ('fields') {
        @if (v.fields(); as b) {
          <h4 class="m-0 text-xs font-semibold tracking-wide text-muted uppercase">{{ b.label }}</h4>
          <dl class="m-0 grid gap-x-6 gap-y-2 sm:grid-cols-2">
            @for (field of b.fields; track $index) {
              <div class="min-w-0"><dt class="text-[0.72rem] text-muted">{{ field.label }}</dt><dd class="m-0 font-semibold wrap-break-word">{{ field.value }}</dd></div>
            }
          </dl>
        }
      }
      @case ('table') {
        @if (v.table(); as b) {
          <h4 class="m-0 text-xs font-semibold tracking-wide text-muted uppercase">{{ b.label }}</h4>
          <div class="overflow-x-auto rounded-md border border-line">
            <!-- En celular cada fila se apila: «columna … dato», sin desplazarse de lado. -->
            <table class="w-full border-collapse text-left text-[0.85rem] max-sm:block">
              <thead class="bg-mist text-[0.72rem] text-muted uppercase max-sm:sr-only"><tr>@for (h of b.head; track $index) { <th class="px-3 py-2 font-semibold">{{ h }}</th> }</tr></thead>
              <tbody class="max-sm:block">@for (row of b.rows; track $index; let first = $first) {
                <tr [class]="'border-line max-sm:block max-sm:py-1.5 ' + (first ? 'border-t max-sm:border-t-0' : 'border-t')">@for (cell of row; track $index; let c = $index) {
                  <td class="px-3 py-2 max-sm:flex max-sm:justify-between max-sm:gap-3 max-sm:py-1 max-sm:text-right">
                    <span class="text-left text-[0.72rem] text-muted uppercase sm:hidden">{{ b.head[c] }}</span>
                    <span class="min-w-0 wrap-break-word">{{ cell }}</span>
                  </td>
                }</tr>
              }</tbody>
            </table>
          </div>
        }
      }
      @case ('kpis') {
        @if (v.kpis(); as b) {
          <div class="grid grid-cols-2 gap-3 md:grid-cols-4">
            @for (item of b.items; track $index) {
              <div [class]="'flex flex-col gap-1 rounded-md border p-3 ' + tone[item.tone].box">
                <span class="text-[0.72rem] leading-tight font-semibold text-muted">{{ item.label }}</span>
                <span class="font-display text-[1.25rem] leading-tight font-bold text-ink">{{ item.value }}</span>
              </div>
            }
          </div>
        }
      }
      @case ('list') {
        @if (v.list(); as b) {
          <h4 class="m-0 text-xs font-semibold tracking-wide text-muted uppercase">{{ b.label }}</h4>
          <ul class="m-0 grid list-none gap-1.5 p-0">
            @for (item of b.items; track $index) {
              <li class="flex gap-2.5 leading-snug"><span aria-hidden="true" [class]="'mt-1.5 size-2 shrink-0 rounded-full ' + tone[b.tone].bar"></span>{{ item }}</li>
            }
          </ul>
        }
      }
      @case ('chips') {
        @if (v.chips(); as b) {
          <h4 class="m-0 text-xs font-semibold tracking-wide text-muted uppercase">{{ b.label }}</h4>
          <ul class="m-0 flex list-none flex-wrap gap-2 p-0">
            @for (chip of b.items; track $index) { <li [class]="'rounded-full px-3 py-1 text-[0.8rem] font-semibold ' + tone[chip.tone].chip">{{ chip.text }}</li> }
          </ul>
        }
      }
      @case ('cards') { <bva-demo-cards [cards]="v.cards()" /> }
      @case ('bars') { <bva-demo-cards [bars]="v.bars()" /> }
    }
  `,
})
export class DemoBlockView {
  readonly block = input.required<DemoBlock>()
  protected readonly tone = TONE_CLASSES
  protected readonly labels = text.view
  /** El bloque como el tipo que toca en cada `@case` (Angular no permite genéricos en la plantilla). */
  protected readonly v = {
    text: this.typed<'text'>(), notice: this.typed<'notice'>(), bubbles: this.typed<'bubbles'>(), fields: this.typed<'fields'>(),
    table: this.typed<'table'>(), kpis: this.typed<'kpis'>(), list: this.typed<'list'>(), chips: this.typed<'chips'>(),
    cards: this.typed<'cards'>(), bars: this.typed<'bars'>(),
  }
  private typed<K extends DemoBlock['kind']>() {
    return computed(() => this.block() as Of<K>)
  }
}
