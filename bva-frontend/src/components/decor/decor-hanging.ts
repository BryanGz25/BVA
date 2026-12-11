import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import * as P from './decorPaths'
import type { OrnamentView } from '../../utils/garland'
import type { SeasonStyle } from '../../config/seasonalDecor'

const ANIM = 'motion-reduce:animate-none'

/**
 * Adornos que cuelgan de un hilo propio y se mecen: corbata (Día del Padre), etiqueta de precio
 * (Black Friday) y murciélago (Halloween). Va aparte de DecorOrnament para que cada archivo quede corto.
 */
@Component({
  // Dentro de un <svg> el componente va sobre un <g>: un elemento propio (<bva-…>) no se dibuja.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'g[bva-decor-hanging]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let o = view();
    <svg:g [class]="'animate-decor-flag ' + anim" [style.animation-delay]="o.flagDelay">
      @switch (kind()) {
        @case ('tie') {
          <svg:line x1="0" y1="0" x2="0" [attr.y2]="o.hang + 1" [attr.stroke]="decor().wire.twist" stroke-width="0.7" />
          <svg:g [attr.transform]="o.tie">
            <svg:path [attr.d]="p.TIE_BLADE" [attr.fill]="url('glass', o.k)" />
            @for (s of p.TIE_STRIPES; track s) {
              <svg:path [attr.d]="s" [attr.stroke]="o.tone.light" stroke-opacity="0.55" stroke-width="1.4" stroke-linecap="round" />
            }
            <svg:path [attr.d]="p.TIE_KNOT" [attr.fill]="o.tone.dark" />
            <svg:path d="M-1.4 6.5C-2.6 12-2.6 18-1.4 24" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="0.8" fill="none" />
          </svg:g>
        }
        @case ('tag') {
          <svg:line x1="0" y1="0" x2="0" [attr.y2]="o.hang + 2" [attr.stroke]="decor().wire.twist" stroke-width="0.7" />
          <svg:g [attr.transform]="o.tag">
            <svg:path [attr.d]="p.TAG_PATH" [attr.fill]="o.tone.main" [attr.stroke]="o.tone.dark" stroke-opacity="0.6" stroke-width="0.7" />
            <svg:path [attr.d]="p.TAG_PATH" [attr.fill]="url('shade')" />
            <svg:circle cy="5.5" r="1.7" fill="#0A0A0B" [attr.stroke]="o.tone.dark" stroke-width="0.5" />
            <svg:text
              y="20.5"
              text-anchor="middle"
              font-family="Sora, Inter, sans-serif"
              font-weight="800"
              [attr.font-size]="o.tagText.length > 2 ? 6.4 : 9"
              [attr.fill]="o.tone.light"
            >
              {{ o.tagText }}
            </svg:text>
          </svg:g>
        }
        @case ('bat') {
          <svg:line x1="0" y1="0" x2="0" [attr.y2]="o.drop + 8" [attr.stroke]="decor().wire.twist" stroke-width="0.6" />
          <svg:g [attr.transform]="'translate(0 ' + (o.drop + 12) + ') scale(1.5)'">
            <svg:path [attr.d]="p.BAT_PATH" fill="#3B2A4F" stroke="#A78BFA" stroke-opacity="0.55" stroke-width="0.6" />
            <svg:circle cx="-1.3" cy="-1.2" r="0.7" fill="#FDE047" />
            <svg:circle cx="1.3" cy="-1.2" r="0.7" fill="#FDE047" />
          </svg:g>
        }
      }
    </svg:g>
  `,
})
export class DecorHanging {
  readonly kind = input.required<'tie' | 'tag' | 'bat'>()
  readonly view = input.required<OrnamentView>()
  readonly decor = input.required<SeasonStyle>()
  readonly gid = input.required<string>()
  protected readonly p = P
  protected readonly anim = ANIM

  protected url(name: string, k?: number): string {
    return `url(#${this.gid()}-${name}${k === undefined ? '' : `-${k}`})`
  }
}
