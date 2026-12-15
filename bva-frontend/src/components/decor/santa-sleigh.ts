import { ChangeDetectionStrategy, Component } from '@angular/core'
import { SPARKLE_PATH } from './decorPaths'
import { Reindeer } from './reindeer'
import { SantaFigure } from './santa-figure'
import { decor } from '../../content/es'

/**
 * Ocho renos: cuatro parejas en fila, cada una un poco más alta que la anterior, como tirando hacia
 * arriba. La fila de atrás va corrida y más oscura para dar profundidad; el de adelante lleva la nariz
 * roja que alumbra. Las parejas alternan el paso y el salto del cuerpo corre en ola a lo largo de la fila.
 */
const PAIRS = [0, 1, 2, 3].map((i) => ({
  x: 140 + i * 64,
  y: 28 - i * 3,
  phase: i % 2 ? '-0.22s' : '0s',
  front: i % 2 ? '0s' : '-0.22s',
  bound: `-${(i * 0.1).toFixed(2)}s`,
  lead: i === 3,
}))
const FRONT_ROW = PAIRS.map((p) => ({ ...p, at: `translate(${p.x} ${p.y})` }))
const BACK_ROW = PAIRS.map((p) => ({ ...p, at: `translate(${p.x + 10} ${p.y - 7})`, phase: p.front, front: p.phase, lead: false }))
/** Riendas de la mano de Santa al arnés de cada reno (con una leve caída entre uno y otro). */
const reins = (row: readonly { x: number; y: number }[]) => {
  let prev = { x: 97, y: 46 }
  let d = 'M97 46'
  for (const p of row) {
    const next = { x: p.x + 22, y: p.y + 39 }
    d += ` Q${((prev.x + next.x) / 2).toFixed(1)} ${((prev.y + next.y) / 2 + 4).toFixed(1)} ${next.x} ${next.y}`
    prev = next
  }
  return d
}
/** Polvo mágico detrás del trineo. */
const TRAIL = [
  { at: 'translate(-4 64) scale(1.1)', delay: '0s' },
  { at: 'translate(-16 54) scale(0.8)', delay: '-0.5s' },
  { at: 'translate(-28 70) scale(0.9)', delay: '-1s' },
  { at: 'translate(-40 60) scale(0.6)', delay: '-0.8s' },
  { at: 'translate(-52 72) scale(0.5)', delay: '-0.3s' },
]
/** Nieve acumulada sobre el borde de arriba del letrero (una ondita por tramo). */
const SNOW = `M-82 27${Array.from({ length: 10 }, (_, i) => {
  const x = -82 - (i + 1) * 31.6
  return ` Q${(x + 15.8).toFixed(1)} ${i % 2 ? 19 : 21} ${x.toFixed(1)} 27`
}).join('')}Z`

/**
 * Santa en su trineo con el saco de regalos y sus ocho renos al galope (dibujo propio, en SVG). El
 * letrero de la promoción va remolcado en la cola del trineo, dibujado fuera del cuadro (a la
 * izquierda): no cambia el tamaño del trineo, y config/santaFlight.ts cuenta su largo en el cruce.
 */
@Component({
  selector: 'bva-santa-sleigh',
  imports: [Reindeer, SantaFigure],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <svg viewBox="-52 0 466 100" class="block h-auto w-full overflow-visible drop-shadow-[0_6px_6px_rgb(0_0_0/0.35)]">
      <defs>
        <linearGradient id="santa-red" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#EF3B44" />
          <stop offset="1" stop-color="#8F1219" />
        </linearGradient>
        <linearGradient id="santa-coat" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#E5323A" />
          <stop offset="1" stop-color="#A3141D" />
        </linearGradient>
        <linearGradient id="santa-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#FFE7A0" />
          <stop offset="0.5" stop-color="#F2B92E" />
          <stop offset="1" stop-color="#B7791F" />
        </linearGradient>
        <linearGradient id="santa-dust" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stop-color="#FFE9A8" />
          <stop offset="1" stop-color="#FFE9A8" stop-opacity="0" />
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
      <!-- Estela de polvo mágico. -->
      <path d="M10 80C-6 86 -26 84 -60 74" stroke="url(#santa-dust)" stroke-width="3" stroke-linecap="round" stroke-dasharray="0.1 6" fill="none" />
      @for (s of trail; track s.at) {
        <path [attr.transform]="s.at" [attr.d]="sparkle" fill="#FFF4C2" class="animate-decor-twinkle motion-reduce:animate-none" [style.animation-delay]="s.delay" />
      }
      <!-- Letrero de la promoción remolcado en la cola del trineo, con sus dos cuerdas. -->
      <path d="M16 60L-80 28M16 66L-80 82" stroke="#E7B422" stroke-width="1.3" fill="none" />
      <g class="animate-banner-wave origin-right [transform-box:fill-box] motion-reduce:animate-none">
        <path d="M-80 26H-400L-380 55L-400 84H-80Z" fill="#C81E28" stroke="url(#santa-gold)" stroke-width="2" stroke-linejoin="round" />
        <path d="M-84 86H-392" stroke="url(#santa-gold)" stroke-width="4" stroke-dasharray="1.4 2.6" />
        <path [attr.d]="snow" fill="#FFFFFF" />
        <path transform="translate(-100 46) scale(0.9)" [attr.d]="sparkle" fill="#F6C445" />
        <path transform="translate(-104 66) scale(0.6)" [attr.d]="sparkle" fill="#FFFFFF" />
        <text x="-235" y="44" text-anchor="middle" dominant-baseline="middle" class="font-display" font-size="13" font-weight="600" fill="#F6C445" letter-spacing="1.6">{{ banner.top }}</text>
        <text x="-235" y="66" text-anchor="middle" dominant-baseline="middle" class="font-display" font-size="23" font-weight="800" fill="#FFFFFF" letter-spacing="0.3">{{ banner.main }}</text>
      </g>
      <!-- Fila de atrás (más oscura y un poco más alta), sus riendas y luego la fila de adelante. -->
      @for (r of backRow; track r.at) {
        <g bva-reindeer [attr.transform]="r.at" [hind]="r.phase" [fore]="r.front" [bound]="r.bound" class="brightness-[0.78] saturate-[0.9]"></g>
      }
      <path [attr.d]="backReins" stroke="#D9A92E" stroke-width="0.9" stroke-opacity="0.8" fill="none" />
      <path [attr.d]="frontReins" stroke="#F6C445" stroke-width="1.2" fill="none" />
      @for (r of frontRow; track r.at) {
        <g bva-reindeer [attr.transform]="r.at" [hind]="r.phase" [fore]="r.front" [bound]="r.bound" [lead]="r.lead"></g>
      }
      <g bva-santa-figure></g>
      <!-- Trineo: caja roja con borde dorado, espiral al frente con su farol y patines. -->
      <path d="M14 50H100C110 50 114 44 116 38C120 40 120 50 114 58C108 68 98 72 86 72H32C22 72 14 64 14 50Z" fill="url(#santa-red)" />
      <path d="M20 54.5H100" stroke="#FFFFFF" stroke-opacity="0.22" stroke-width="2" stroke-linecap="round" />
      <path d="M14 50H100C110 50 114 44 116 38" stroke="url(#santa-gold)" stroke-width="2.6" stroke-linecap="round" fill="none" />
      <path d="M34 62C38 57 45 57 47 62C49 67 56 67 58 62C60 57 67 57 69 62" stroke="url(#santa-gold)" stroke-width="1.6" fill="none" />
      <path transform="translate(86 62) scale(0.9)" [attr.d]="sparkle" fill="#F6C445" />
      <path d="M116 38C118 28 130 26 131.5 34C132.5 40 125 43 122 39C120 36 124 33 126.5 36" stroke="url(#santa-gold)" stroke-width="2.4" stroke-linecap="round" fill="none" />
      <path d="M131.5 34V39" stroke="#B7791F" stroke-width="1" />
      <circle cx="131.5" cy="44" r="8" fill="#FFD36B" opacity="0.35" class="animate-decor-twinkle motion-reduce:animate-none" />
      <rect x="128.5" y="39" width="6" height="9" rx="1.2" fill="#FFE9A8" stroke="url(#santa-gold)" stroke-width="1.2" />
      <path d="M36 72L34 84M90 72L92 84" stroke="#B8860B" stroke-width="2.5" />
      <path d="M8 84H112C126 84 131 74 122 70M8 84C0 84 0 74 7 75" stroke="url(#santa-gold)" stroke-width="3.2" stroke-linecap="round" fill="none" />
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
  protected readonly snow = SNOW
  protected readonly banner = decor.santaBanner
}
