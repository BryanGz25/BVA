import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { CopyButton } from '../panel/copy-button'
import { TONE_CLASSES, type DemoBlock } from '../../utils/agentLiveDemo'

type Cards = Extract<DemoBlock, { kind: 'cards' }>
type Bars = Extract<DemoBlock, { kind: 'bars' }>

/** Tarjetas (rutas, prospectos, riesgos, promociones) y barras de ocupación de la demostración. */
@Component({
  selector: 'bva-demo-cards',
  imports: [CopyButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-2' },
  template: `
    @if (cards(); as block) {
      <h4 class="m-0 text-xs font-semibold tracking-wide text-muted uppercase">{{ block.label }}</h4>
      <div class="grid gap-3 md:grid-cols-2">
        @for (card of block.cards; track $index) {
          <article class="flex flex-col gap-2 rounded-md border border-line bg-white p-4">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <h5 class="m-0 text-[0.95rem] leading-snug font-semibold">{{ card.title }}</h5>
              @if (card.badge; as badge) {
                <span [class]="'shrink-0 rounded-full px-2.5 py-0.5 text-[0.7rem] font-bold ' + tone[badge.tone].chip">{{ badge.text }}</span>
              }
            </div>
            @if (card.subtitle) {
              <p class="m-0 text-[0.8rem] text-muted">{{ card.subtitle }}</p>
            }
            @if (card.ordered) {
              <ol class="m-0 grid list-none gap-1.5 p-0">
                @for (line of card.lines; track $index) {
                  <li class="flex gap-2 text-[0.85rem] leading-snug">
                    <span aria-hidden="true" class="grid size-5 shrink-0 place-items-center rounded-full bg-ink text-[0.65rem] font-bold text-white">{{ $index + 1 }}</span>
                    {{ line }}
                  </li>
                }
              </ol>
            } @else {
              @for (line of card.lines; track $index) {
                <p class="m-0 text-[0.85rem] leading-snug">{{ line }}</p>
              }
            }
            @if (card.quote) {
              <p class="m-0 rounded-md rounded-tl-none border border-[rgba(47,91,255,0.25)] bg-[rgba(47,91,255,0.06)] p-3 text-[0.85rem] leading-snug">{{ card.quote }}</p>
              <bva-copy-button [value]="card.quote" />
            }
          </article>
        }
      </div>
    }
    @if (bars(); as block) {
      <h4 class="m-0 text-xs font-semibold tracking-wide text-muted uppercase">{{ block.label }}</h4>
      <ul class="m-0 grid list-none gap-3 p-0">
        @for (bar of block.bars; track $index) {
          <li class="grid gap-1">
            <div class="flex items-baseline justify-between gap-3 text-[0.85rem]">
              <span class="font-semibold">{{ bar.label }}</span>
              <span class="font-display font-bold">{{ percent(bar.value) }}</span>
            </div>
            <div class="h-2.5 overflow-hidden rounded-full bg-mist" role="img" [attr.aria-label]="bar.label + ' ' + percent(bar.value)">
              <div
                [class]="'h-full origin-left animate-bar-rise rounded-full ' + (bar.value >= 75 ? tone.good.bar : bar.value >= 45 ? tone.info.bar : tone.warn.bar)"
                [style.width.%]="bar.value"
              ></div>
            </div>
            <span class="text-[0.78rem] text-muted">{{ bar.caption }}</span>
          </li>
        }
      </ul>
    }
  `,
})
export class DemoCards {
  readonly cards = input<Cards | null>(null)
  readonly bars = input<Bars | null>(null)
  protected readonly tone = TONE_CLASSES
  protected percent = (value: number) => `${value.toFixed(1).replace('.', ',')} %`
}
