import { ChangeDetectionStrategy, Component } from '@angular/core'
import { SPARKLE_PATH } from './decorPaths'
import { Reindeer } from './reindeer'
import { decor } from '../../content/es'

/**
 * Doce renos: seis parejas en fila, cada pareja un poco más alta que la anterior, como tirando
 * hacia arriba. La fila de atrás va corrida y más oscura para dar profundidad. Las parejas
 * alternan el paso del galope y el salto del cuerpo corre en ola de la primera a la última.
 */
const PAIRS = [0, 1, 2, 3, 4, 5].map((i) => ({
  x: 140 + i * 62,
  y: 28 - i * 2.6,
  phase: i % 2 ? '-0.22s' : '0s',
  front: i % 2 ? '0s' : '-0.22s',
  bound: `-${(i * 0.075).toFixed(3)}s`,
}))
const FRONT_ROW = PAIRS.map((p) => ({ ...p, at: `translate(${p.x} ${p.y.toFixed(1)})` }))
const BACK_ROW = PAIRS.map((p) => ({ ...p, at: `translate(${p.x + 10} ${(p.y - 7).toFixed(1)})`, phase: p.front, front: p.phase }))
/** Riendas de la mano de Santa al arnés de cada reno (con una leve caída entre uno y otro). */
const reins = (row: readonly { x: number; y: number }[]) => {
  let prev = { x: 96, y: 46 }
  let d = 'M96 46'
  for (const p of row) {
    const next = { x: p.x + 22, y: p.y + 39 }
    d += ` Q${((prev.x + next.x) / 2).toFixed(1)} ${((prev.y + next.y) / 2 + 4).toFixed(1)} ${next.x.toFixed(1)} ${next.y.toFixed(1)}`
    prev = next
  }
  return d
}
/** Estela de destellos detrás del trineo. */
const TRAIL = [
  { at: 'translate(-6 62) scale(1.1)', delay: '0s' },
  { at: 'translate(-20 52) scale(0.8)', delay: '-0.5s' },
  { at: 'translate(-32 68) scale(0.9)', delay: '-1s' },
  { at: 'translate(-44 58) scale(0.6)', delay: '-0.8s' },
]
/**
 * Santa en su trineo con el saco de regalos y sus doce renos al galope (dibujo propio, en SVG). El
 * letrero de la promoción va remolcado en la cola del trineo, dibujado fuera del cuadro (a la
 * izquierda): no cambia el tamaño del trineo, y config/santaFlight.ts cuenta su largo en el cruce.
 */
@Component({
  selector: 'bva-santa-sleigh',
  imports: [Reindeer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <svg viewBox="-52 0 584 100" class="block h-auto w-full overflow-visible drop-shadow-[0_6px_6px_rgb(0_0_0/0.35)]">
      <defs>
        <linearGradient id="santa-red" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#EF3B44" />
          <stop offset="1" stop-color="#8F1219" />
        </linearGradient>
        <linearGradient id="santa-coat" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#E5323A" />
          <stop offset="1" stop-color="#A3141D" />
        </linearGradient>
        <linearGradient id="reindeer-fur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#B07A44" />
          <stop offset="1" stop-color="#7A4B25" />
        </linearGradient>
        <radialGradient id="reindeer-head" cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stop-color="#B8804A" />
          <stop offset="1" stop-color="#8A5A2E" />
        </radialGradient>
      </defs>
      @for (s of trail; track s.at) {
        <path [attr.transform]="s.at" [attr.d]="sparkle" fill="#FFF4C2" class="animate-decor-twinkle motion-reduce:animate-none" [style.animation-delay]="s.delay" />
      }
      <!-- Letrero de la promoción remolcado en la cola del trineo, con sus dos cuerdas. -->
      <path d="M16 60L-80 28M16 66L-80 82" stroke="#E7B422" stroke-width="1.3" fill="none" />
      <g class="animate-banner-wave origin-right [transform-box:fill-box] motion-reduce:animate-none">
        <path d="M-80 26H-420L-400 55L-420 84H-80Z" fill="#C81E28" stroke="#F6C445" stroke-width="1.8" stroke-linejoin="round" />
        <path d="M-96 31H-396" stroke="#FFFFFF" stroke-opacity="0.25" stroke-width="2" />
        <text x="-240" y="44" text-anchor="middle" dominant-baseline="middle" class="font-display" font-size="13" font-weight="600" fill="#F6C445" letter-spacing="1.6">{{ banner.top }}</text>
        <text x="-240" y="66" text-anchor="middle" dominant-baseline="middle" class="font-display" font-size="23" font-weight="800" fill="#FFFFFF" letter-spacing="0.3">{{ banner.main }}</text>
      </g>
      <!-- Fila de atrás (más oscura y un poco más alta), sus riendas y luego la fila de adelante. -->
      @for (r of backRow; track r.at) {
        <g bva-reindeer [attr.transform]="r.at" [hind]="r.phase" [fore]="r.front" [bound]="r.bound" class="brightness-[0.78] saturate-[0.9]"></g>
      }
      <path [attr.d]="backReins" stroke="#D9A92E" stroke-width="0.9" stroke-opacity="0.8" fill="none" />
      <path [attr.d]="frontReins" stroke="#F6C445" stroke-width="1.2" fill="none" />
      @for (r of frontRow; track r.at) {
        <g bva-reindeer [attr.transform]="r.at" [hind]="r.phase" [fore]="r.front" [bound]="r.bound"></g>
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
  protected readonly frontRow = FRONT_ROW
  protected readonly backRow = BACK_ROW
  protected readonly frontReins = reins(FRONT_ROW)
  protected readonly backReins = reins(BACK_ROW.map((r) => ({ x: r.x + 10, y: r.y - 7 })))
  protected readonly trail = TRAIL
  protected readonly sparkle = SPARKLE_PATH
  protected readonly banner = decor.santaBanner
}
