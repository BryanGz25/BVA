import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { DecorOrnament } from './decor-ornament'
import { FLAG_PATH } from './decorPaths'
import { garlandSegment } from '../../utils/garland'
import type { SeasonStyle } from '../../config/seasonalDecor'

let nextId = 0

/**
 * Guirnalda que cruza todo el ancho: un hilo que cuelga en curvas y adornos dibujados con luz,
 * sombra y brillo (vidrio, tela o metal). Se dibuja un tramo y se repite con <use>; la pantalla
 * recorta lo que sobra, así se adapta a cualquier ancho sin estirarse.
 */
@Component({
  selector: 'bva-garland',
  imports: [DecorOrnament],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <svg aria-hidden="true" width="100%" [attr.height]="decor().height * scale()" class="block overflow-hidden drop-shadow-[0_3px_3px_rgb(0_0_0/0.28)]">
      <defs>
        @for (t of decor().tones; track $index) {
          <radialGradient [attr.id]="gid + '-glass-' + $index" cx="0.36" cy="0.3" r="0.8">
            <stop offset="0" [attr.stop-color]="t.light" />
            <stop offset="0.45" [attr.stop-color]="t.main" />
            <stop offset="1" [attr.stop-color]="t.dark" />
          </radialGradient>
          <radialGradient [attr.id]="gid + '-halo-' + $index">
            <stop offset="0" [attr.stop-color]="t.main" stop-opacity="0.32" />
            <stop offset="0.45" [attr.stop-color]="t.main" stop-opacity="0.1" />
            <stop offset="1" [attr.stop-color]="t.main" stop-opacity="0" />
          </radialGradient>
        }
        <linearGradient [attr.id]="gid + '-cap'" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#0E2318" />
          <stop offset="0.4" stop-color="#3C6B50" />
          <stop offset="1" stop-color="#0B1A12" />
        </linearGradient>
        <linearGradient [attr.id]="gid + '-shade'" x1="0" y1="0" x2="1" y2="0.35">
          <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.32" />
          <stop offset="0.45" stop-color="#FFFFFF" stop-opacity="0" />
          <stop offset="1" stop-color="#000000" stop-opacity="0.28" />
        </linearGradient>
        <radialGradient [attr.id]="gid + '-ember'">
          <stop offset="0" stop-color="#FDE047" stop-opacity="0.55" />
          <stop offset="0.5" stop-color="#FB923C" stop-opacity="0.18" />
          <stop offset="1" stop-color="#FB923C" stop-opacity="0" />
        </radialGradient>
        <clipPath [attr.id]="gid + '-flag'"><path [attr.d]="flag" /></clipPath>
        <g [attr.id]="gid + '-tramo'">
          @if (!segment().tilt) {
            <path [attr.d]="segment().wire" [attr.stroke]="decor().wire.main" [attr.stroke-width]="segment().width" fill="none" stroke-linecap="round" />
            @if (segment().twist) {
              <path [attr.d]="segment().wire" [attr.stroke]="decor().wire.twist" [attr.stroke-width]="segment().width * 0.55" stroke-dasharray="2.4 2.6" fill="none" />
            }
          }
          @for (o of segment().ornaments; track o.i) {
            <g [attr.transform]="o.transform" bva-decor-ornament [shape]="decor().shape" [view]="o" [decor]="decor()" [gid]="gid"></g>
          }
          @if (segment().tilt) {
            <path [attr.d]="segment().wire" [attr.stroke]="decor().wire.main" [attr.stroke-width]="segment().width" fill="none" stroke-linecap="round" />
            @if (segment().twist) {
              <path [attr.d]="segment().wire" [attr.stroke]="decor().wire.twist" [attr.stroke-width]="segment().width * 0.55" stroke-dasharray="2.4 2.6" fill="none" />
            }
          }
        </g>
      </defs>
      <g [attr.transform]="'scale(' + scale() + ')'">
        @for (x of segment().copies; track x) {
          <use [attr.href]="'#' + gid + '-tramo'" [attr.x]="x" />
        }
      </g>
    </svg>
  `,
})
export class Garland {
  /** Estilo de la festividad (config/seasonalDecor). */
  readonly decor = input.required<SeasonStyle>()
  /** Tamaño del dibujo (1 = el de la festividad). Bajo el menú va más pequeña para no tocar los títulos. */
  readonly scale = input(1)
  /** Prefijo único de los degradados: dos guirnaldas en la misma página no se mezclan. */
  protected readonly gid = `guirnalda-${nextId++}`
  protected readonly flag = FLAG_PATH
  protected readonly segment = computed(() => garlandSegment(this.decor()))
}
