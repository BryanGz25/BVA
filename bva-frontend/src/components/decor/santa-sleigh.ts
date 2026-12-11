import { ChangeDetectionStrategy, Component } from '@angular/core'
import { SPARKLE_PATH } from './decorPaths'

/** Dos renos en fila: el de adelante va más alto, como tirando hacia arriba. */
const REINDEER = [
  { at: 'translate(166 26)', phase: '0s', front: '-0.22s' },
  { at: 'translate(236 16)', phase: '-0.22s', front: '0s' },
]
/** Estela de destellos detrás del trineo. */
const TRAIL = [
  { at: 'translate(-6 62) scale(1.1)', delay: '0s' },
  { at: 'translate(-20 52) scale(0.8)', delay: '-0.5s' },
  { at: 'translate(-32 68) scale(0.9)', delay: '-1s' },
  { at: 'translate(-44 58) scale(0.6)', delay: '-0.8s' },
]
const LEGS = 'animate-santa-gallop origin-top [transform-box:fill-box] motion-reduce:animate-none'

/** Santa en su trineo con el saco de regalos y dos renos al galope (dibujo propio, en SVG). */
@Component({
  selector: 'bva-santa-sleigh',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <svg viewBox="-52 0 372 100" class="block h-auto w-full overflow-visible drop-shadow-[0_6px_6px_rgb(0_0_0/0.35)]">
      <defs>
        <linearGradient id="santa-red" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#EF3B44" />
          <stop offset="1" stop-color="#8F1219" />
        </linearGradient>
        <linearGradient id="santa-coat" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#E5323A" />
          <stop offset="1" stop-color="#A3141D" />
        </linearGradient>
      </defs>
      @for (s of trail; track s.at) {
        <path [attr.transform]="s.at" [attr.d]="sparkle" fill="#FFF4C2" class="animate-decor-twinkle motion-reduce:animate-none" [style.animation-delay]="s.delay" />
      }
      <!-- Riendas: de la mano de Santa a los dos renos. -->
      <path d="M96 46C130 40 158 50 190 54M190 54C215 52 236 44 262 44" stroke="#F6C445" stroke-width="1.2" fill="none" />
      @for (r of reindeer; track r.at) {
        <g [attr.transform]="r.at">
          <g [class]="legs" [style.animation-delay]="r.phase">
            <path d="M14 44L8 57L11 59M20 45L17 59" stroke="#5C3A1E" stroke-width="3" stroke-linecap="round" fill="none" />
          </g>
          <g [class]="legs" [style.animation-delay]="r.front">
            <path d="M42 43L50 54L53 53M37 45L41 59" stroke="#5C3A1E" stroke-width="3" stroke-linecap="round" fill="none" />
          </g>
          <path d="M8 37L2 32L7 41Z" fill="#E8D3B5" />
          <path d="M8 40C8 32 18 30 30 31C40 32 46 33 48 38C49 44 42 48 30 48C18 48 8 47 8 40Z" fill="#9A6534" />
          <path d="M14 44C22 47 36 47 44 43" stroke="#D9B48A" stroke-width="2" stroke-opacity="0.7" fill="none" />
          <path d="M22 31V48" stroke="#D7262E" stroke-width="2.5" />
          <path d="M40 35C44 30 47 25 50 21L56 23C53 29 49 35 46 40Z" fill="#9A6534" />
          <path d="M44 33C46 37 47 40 46 44" stroke="#D7262E" stroke-width="3" fill="none" />
          <circle cx="46.5" cy="44.5" r="2" fill="#F6C445" />
          <path d="M53 15C52 9 49 5 45 3M50 9L46 9M52 12L49 12M57 15C58 9 61 5 65 3M60 8L64 9M58 11L61 12" stroke="#E6CFA3" stroke-width="1.6" stroke-linecap="round" fill="none" />
          <path d="M51 17L45 13L50 20Z" fill="#8B5A2B" />
          <ellipse cx="56" cy="20" rx="7.5" ry="5" transform="rotate(15 56 20)" fill="#A8703C" />
          <ellipse cx="62" cy="22.5" rx="3.4" ry="2.6" fill="#C48A55" />
          <circle cx="64.6" cy="22" r="1.4" fill="#2B1A0E" />
          <circle cx="55.5" cy="18.5" r="0.9" fill="#111111" />
        </g>
      }
      <!-- Saco de regalos detrás de Santa. -->
      <path d="M18 50C11 32 22 18 36 20C47 21 51 34 46 50Z" fill="#7A4E2D" />
      <rect x="22" y="20" width="10" height="9" rx="1" fill="#2F5BFF" transform="rotate(-12 27 24)" />
      <rect x="33" y="15" width="9" height="10" rx="1" fill="#1F8A4C" transform="rotate(10 37 20)" />
      <path d="M37 15V25M33 20H42" stroke="#F6C445" stroke-width="1.4" transform="rotate(10 37 20)" />
      <!-- Santa. -->
      <path d="M50 54C48 36 56 28 66 28C76 28 82 36 80 54Z" fill="url(#santa-coat)" />
      <path d="M64 30V52" stroke="#F4F4F5" stroke-width="2.6" />
      <rect x="51" y="44" width="29" height="4" fill="#18181B" />
      <rect x="62" y="43.4" width="5" height="5.2" fill="none" stroke="#F6C445" stroke-width="1.2" />
      <path d="M74 36C82 38 88 42 93 44" stroke="#C81E28" stroke-width="6" stroke-linecap="round" fill="none" />
      <circle cx="89" cy="42.5" r="3.2" fill="#F4F4F5" />
      <circle cx="95" cy="45" r="3" fill="#18181B" />
      <circle cx="68" cy="20" r="7" fill="#F2C4A0" />
      <path d="M61 21C61 31 66 36 70 36C75 36 77 29 75 21C72 25 64 25 61 21Z" fill="#F4F4F5" />
      <ellipse cx="70.5" cy="23" rx="4.4" ry="1.7" fill="#FFFFFF" />
      <circle cx="73" cy="20" r="1.6" fill="#F59E9E" opacity="0.7" />
      <circle cx="70.5" cy="17.8" r="0.9" fill="#111111" />
      <path d="M61 16C62 6 72 4 77 15Z" fill="#C81E28" />
      <path d="M66 8C60 3 52 4 48 9" stroke="#C81E28" stroke-width="4" stroke-linecap="round" fill="none" />
      <circle cx="47.5" cy="9.5" r="3.2" fill="#F4F4F5" />
      <rect x="59" y="13.5" width="19" height="4.6" rx="2.3" fill="#F4F4F5" />
      <!-- Trineo. -->
      <path d="M14 50H100C110 50 114 44 116 38C120 40 120 50 114 58C108 68 98 72 86 72H32C22 72 14 64 14 50Z" fill="url(#santa-red)" />
      <path d="M16 54H104M40 62C44 58 50 58 52 62C54 66 60 66 62 62C64 58 70 58 72 62" stroke="#F6C445" stroke-width="1.4" stroke-opacity="0.85" fill="none" />
      <path d="M116 38C118 30 126 30 126 36C126 40 121 41 120 38" stroke="#E7B422" stroke-width="2" fill="none" />
      <path d="M36 72L34 84M90 72L92 84" stroke="#B8860B" stroke-width="2.5" />
      <path d="M10 84H112C124 84 128 76 122 72M10 84C2 84 2 74 9 75" stroke="#E7B422" stroke-width="3" stroke-linecap="round" fill="none" />
    </svg>
  `,
})
export class SantaSleigh {
  protected readonly reindeer = REINDEER
  protected readonly trail = TRAIL
  protected readonly sparkle = SPARKLE_PATH
  protected readonly legs = LEGS
}
