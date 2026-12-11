import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import type { ParticleShape } from '../../config/seasonalDecor'

/** Brazos del copo de nieve. */
const ARMS = [0, 60, 120, 180, 240, 300]

/** Una figura que cae: copo de nieve, confeti, corazón, pétalo u hoja, dibujada en 24×24. */
@Component({
  selector: 'bva-decor-particle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <svg viewBox="-12 -12 24 24" width="1em" height="1em" class="block overflow-visible">
      @switch (shape()) {
        @case ('snow') {
          <g [attr.stroke]="color()" stroke-width="1.5" stroke-linecap="round" fill="none">
            @for (a of arms; track a) {
              <g [attr.transform]="'rotate(' + a + ')'">
                <path d="M0 0V-10.5" />
                <path d="M0-6.5L-3-9.5M0-6.5L3-9.5M0-3.2L-2-5M0-3.2L2-5" stroke-width="1.1" />
              </g>
            }
            <circle r="1.4" [attr.fill]="color()" stroke="none" />
          </g>
        }
        @case ('confetti') {
          <rect x="-3.5" y="-8" width="7" height="16" rx="1" [attr.fill]="color()" stroke="#000000" stroke-opacity="0.15" stroke-width="0.5" />
          <rect x="-3.5" y="-8" width="3" height="16" rx="1" fill="#FFFFFF" opacity="0.3" />
        }
        @case ('heart') {
          <path d="M0-3C0-7-6-8.5-8-4.5C-10 0-5 4.5 0 9C5 4.5 10 0 8-4.5C6-8.5 0-7 0-3Z" [attr.fill]="color()" />
          <ellipse cx="-4.4" cy="-3.6" rx="1.8" ry="1" transform="rotate(-35 -4.4 -3.6)" fill="#FFFFFF" opacity="0.6" />
        }
        @case ('petal') {
          <path d="M0 10C-7 5-6.5-5 0-10C6.5-5 7 5 0 10Z" [attr.fill]="color()" />
          <path d="M0 8V-7" stroke="#000000" stroke-opacity="0.12" stroke-width="0.7" />
        }
        @case ('leaf') {
          <path
            d="M0-11L2.4-5.5 7.5-7 5.6-2 10.5 0 5 2.6 6.5 7.5 1.2 5.2 0 11-1.2 5.2-6.5 7.5-5 2.6-10.5 0-5.6-2-7.5-7-2.4-5.5Z"
            [attr.fill]="color()"
          />
          <path d="M0 11V-8M0 1L5-4M0 1L-5-4" stroke="#000000" stroke-opacity="0.25" stroke-width="0.7" fill="none" />
        }
      }
    </svg>
  `,
})
export class DecorParticle {
  readonly shape = input.required<ParticleShape>()
  readonly color = input.required<string>()
  protected readonly arms = ARMS
}
