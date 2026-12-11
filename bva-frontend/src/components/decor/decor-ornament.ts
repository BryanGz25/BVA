import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import * as P from './decorPaths'
import { DecorHanging } from './decor-hanging'
import type { OrnamentView } from '../../utils/garland'
import type { GarlandShape, SeasonStyle } from '../../config/seasonalDecor'

const ANIM = 'motion-reduce:animate-none'

/**
 * Un adorno de la guirnalda, dibujado con luz y sombra: luz de vidrio con halo, banderín de tela
 * con la bandera de Costa Rica, estrella facetada, corazón brillante, flor con hojas o calabaza
 * encendida. Corbatas, etiquetas y murciélagos van en DecorHanging. Los que cuelgan de un hilo se
 * mecen como péndulo, cada uno a su ritmo.
 */
@Component({
  // Dentro de un <svg> el componente va sobre un <g>: un elemento propio (<bva-…>) no se dibuja.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'g[bva-decor-ornament]',
  imports: [DecorHanging],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let o = view();
    @switch (shape()) {
      @case ('lights') {
        <svg:g [attr.transform]="o.lightRotate">
          <svg:circle cy="15" r="15" [attr.fill]="url('halo', o.k)" [class]="'animate-decor-glow ' + anim" [style.animation-delay]="o.glowDelay" />
          <svg:rect x="-3.2" y="-1" width="6.4" height="7.5" rx="1.4" [attr.fill]="url('cap')" opacity="0.85" />
          <!-- Vidrio traslúcido: deja ver lo de atrás, con el borde un poco más marcado. -->
          <svg:path [attr.d]="p.BULB_PATH" [attr.fill]="url('glass', o.k)" fill-opacity="0.38" [attr.stroke]="o.tone.main" stroke-opacity="0.38" stroke-width="0.6" />
          <svg:path [attr.d]="p.BULB_SHINE" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="1.3" stroke-linecap="round" fill="none" />
        </svg:g>
      }
      @case ('pennants') {
        <svg:g [class]="'animate-decor-flag ' + anim" [style.animation-delay]="o.flagDelay">
          <svg:path [attr.d]="p.FLAG_PATH" transform="translate(1.6 2.4)" fill="#000000" opacity="0.16" />
          <svg:g [attr.clip-path]="url('flag')">
            @for (s of o.pennant?.stripes ?? []; track s[0]) {
              <svg:rect x="-18" [attr.y]="s[0]" width="36" [attr.height]="s[1]" [attr.fill]="decor().tones[s[2]]?.main" />
            }
            @if (o.pennant?.triangle !== undefined) {
              <svg:path [attr.d]="p.PENNANT_TRIANGLE" [attr.fill]="decor().tones[o.pennant!.triangle!]?.main" />
            }
            <svg:rect x="-18" y="0" width="36" height="44" [attr.fill]="url('shade')" />
          </svg:g>
          <svg:path [attr.d]="p.FLAG_PATH" fill="none" stroke="#000000" stroke-opacity="0.14" stroke-width="0.6" />
          <svg:rect x="-18.5" y="-1.6" width="37" height="4" rx="1" fill="#F3EBD6" />
          <svg:line x1="-16" y1="4" x2="16" y2="4" stroke="#000000" stroke-opacity="0.22" stroke-width="0.6" stroke-dasharray="1.6 1.4" />
        </svg:g>
      }
      @case ('stars') {
        <svg:g [class]="'animate-decor-flag ' + anim" [style.animation-delay]="o.flagDelay">
          <svg:line x1="0" y1="0" x2="0" [attr.y2]="o.star.y - o.star.r * 0.9" [attr.stroke]="decor().wire.twist" stroke-width="0.7" />
          <svg:g [attr.transform]="o.star.rotate">
            @for (f of o.star.facets; track f.light) {
              <svg:polygon [attr.points]="f.light" [attr.fill]="o.tone.light" />
              <svg:polygon [attr.points]="f.dark" [attr.fill]="o.tone.main" />
            }
            <svg:circle [attr.r]="o.star.r * 0.16" [attr.fill]="o.tone.light" />
          </svg:g>
          @if (o.star.sparkle) {
            <svg:path [attr.transform]="o.star.sparkle" [attr.d]="p.SPARKLE_PATH" fill="#FFFFFF" [class]="'animate-decor-twinkle ' + anim" [style.animation-delay]="o.twinkleDelay" />
          }
        </svg:g>
      }
      @case ('hearts') {
        <svg:g [class]="'animate-decor-flag ' + anim" [style.animation-delay]="o.flagDelay">
          <svg:line x1="0" y1="0" x2="0" [attr.y2]="o.drop + 2" [attr.stroke]="decor().wire.twist" stroke-width="0.7" />
          @if (o.twinHeart) {
            <svg:path [attr.d]="p.HEART_PATH" [attr.transform]="'translate(0 ' + o.drop * 0.3 + ') scale(0.42)'" [attr.fill]="url('glass', (o.k + 1) % decor().tones.length)" />
          }
          <svg:g [attr.transform]="o.heart">
            <svg:path [attr.d]="p.HEART_PATH" [attr.fill]="url('glass', o.k)" />
            <svg:ellipse cx="-6.5" cy="2.6" rx="2.8" ry="1.6" transform="rotate(-35 -6.5 2.6)" fill="#FFFFFF" opacity="0.7" />
            <svg:circle cx="-2.6" cy="0.6" r="0.9" fill="#FFFFFF" opacity="0.8" />
          </svg:g>
        </svg:g>
      }
      @case ('flowers') {
        <svg:g>
          <svg:path [attr.d]="p.LEAF_PATH" transform="translate(9 1) rotate(-28)" fill="#3F8F3A" />
          <svg:path [attr.d]="p.LEAF_PATH" transform="translate(9 1) rotate(32) scale(0.8)" fill="#2F6E2B" />
          <svg:g [attr.transform]="o.flower">
            @switch (o.flowerKind) {
              @case ('daisy') {
                @for (a of p.DAISY_ANGLES; track a) {
                  <svg:path [attr.d]="p.DAISY_PETAL" [attr.transform]="'rotate(' + a + ')'" [attr.fill]="o.tone.light" [attr.stroke]="o.tone.main" stroke-opacity="0.55" stroke-width="0.5" />
                }
                <svg:circle r="4" fill="#F5B301" stroke="#B45309" stroke-opacity="0.5" stroke-width="0.6" />
                <svg:circle cx="-1.1" cy="-1.2" r="1.2" fill="#FFF3B0" />
              }
              @case ('rose') {
                @for (a of p.PETAL_ANGLES; track a) {
                  <svg:path [attr.d]="p.ROSE_PETAL" [attr.transform]="'rotate(' + a + ')'" [attr.fill]="url('glass', o.k)" [attr.stroke]="o.tone.dark" stroke-opacity="0.25" stroke-width="0.5" />
                }
                <svg:circle r="5.6" [attr.fill]="o.tone.main" [attr.stroke]="o.tone.dark" stroke-opacity="0.35" stroke-width="0.5" />
                <svg:path [attr.d]="p.ROSE_SWIRL" [attr.stroke]="o.tone.dark" stroke-opacity="0.55" stroke-width="0.9" stroke-linecap="round" fill="none" />
                <svg:ellipse cx="-2.4" cy="-3" rx="1.8" ry="1" transform="rotate(-35 -2.4 -3)" fill="#FFFFFF" opacity="0.45" />
              }
              @default {
                @for (a of p.PETAL_ANGLES; track a) {
                  <svg:path [attr.d]="p.PETAL_PATH" [attr.transform]="'rotate(' + a + ')'" [attr.fill]="url('glass', o.k)" stroke="#000000" stroke-opacity="0.08" stroke-width="0.4" />
                }
                <svg:circle r="3.4" fill="#F5B301" stroke="#B45309" stroke-opacity="0.5" stroke-width="0.6" />
                <svg:circle cx="-0.9" cy="-1" r="1" fill="#FFF3B0" />
              }
            }
          </svg:g>
        </svg:g>
      }
      @case ('pumpkins') {
        @if (o.bat) {
          <svg:g bva-decor-hanging kind="bat" [view]="o" [decor]="decor()" [gid]="gid()"></svg:g>
        } @else {
          <svg:g [class]="'animate-decor-flag ' + anim" [style.animation-delay]="o.flagDelay">
            <svg:line x1="0" y1="0" x2="0" [attr.y2]="o.drop + 2" [attr.stroke]="decor().wire.twist" stroke-width="0.8" />
            <svg:g [attr.transform]="o.pumpkin">
              <svg:circle r="22" [attr.fill]="url('ember')" [class]="'animate-decor-glow ' + anim" [style.animation-delay]="o.glowDelay" />
              <svg:path [attr.d]="p.PUMPKIN_STEM" stroke="#4D7C0F" stroke-width="2.6" stroke-linecap="round" fill="none" />
              @for (l of p.PUMPKIN_LOBES; track l.cx) {
                <svg:ellipse [attr.cx]="l.cx" cy="1" [attr.rx]="l.rx" [attr.ry]="l.ry" [attr.fill]="url('glass', o.k)" stroke="#000000" stroke-opacity="0.18" stroke-width="0.5" />
              }
              <svg:path [attr.d]="p.PUMPKIN_FACE" fill="#FFE58A" />
            </svg:g>
          </svg:g>
        }
      }
      @case ('ties') {
        <svg:g bva-decor-hanging kind="tie" [view]="o" [decor]="decor()" [gid]="gid()"></svg:g>
      }
      @case ('tags') {
        <svg:g bva-decor-hanging kind="tag" [view]="o" [decor]="decor()" [gid]="gid()"></svg:g>
      }
    }
  `,
})
export class DecorOrnament {
  readonly shape = input.required<GarlandShape>()
  readonly view = input.required<OrnamentView>()
  readonly decor = input.required<SeasonStyle>()
  /** Prefijo de los degradados de la guirnalda que lo contiene. */
  readonly gid = input.required<string>()
  protected readonly p = P
  protected readonly anim = ANIM

  /** Referencia a un degradado de la guirnalda: url(#guirnalda-0-glass-2). */
  protected url(name: string, k?: number): string {
    return `url(#${this.gid()}-${name}${k === undefined ? '' : `-${k}`})`
  }
}
