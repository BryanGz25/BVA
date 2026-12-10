import { FLAG_PATH, decorIds } from './DecorDefs'
import { starFacets } from '../../utils/decorGeometry'
import type { SeasonStyle, Tone } from '../../config/seasonalDecor'

export type OrnamentProps = { i: number; k: number; tone: Tone; style: SeasonStyle; ids: ReturnType<typeof decorIds> }

/** Retraso escalonado para que cada adorno se mueva a su ritmo (nunca todos a la vez). */
const delay = (i: number, cycle: number) => ({ animationDelay: `-${((i * 0.73) % cycle).toFixed(2)}s` })
/** Largo del hilo de cada adorno colgante: varía para que no se vean en fila. */
const DROPS = [8, 22, 14, 28, 17, 11]
const drop = (i: number) => DROPS[i % DROPS.length]!
const HEART = 'M0 5C0 1-3.6-2-7-2C-11-2-13 1.5-13 4.8C-13 10.6-6 14.6 0 20C6 14.6 13 10.6 13 4.8C13 1.5 11-2 7-2C3.6-2 0 1 0 5Z'
const PETAL = 'M0 0C-4.6-2.8-5-9.6 0-12.5C5-9.6 4.6-2.8 0 0Z'
const LEAF = 'M0 0C3-4.4 9.5-4.6 13 0C9.5 4.6 3 4.4 0 0Z'

/** Luz navideña de vidrio con casquillo, reflejo y un halo que titila a su propio ritmo. */
export function Light({ i, k, ids }: OrnamentProps) {
  return (
    <g transform={`rotate(${i % 2 ? 9 : -7}) scale(1.15)`}>
      <circle cy="15" r="15" fill={ids.halo(k)} className="animate-decor-glow motion-reduce:animate-none" style={delay(i, 2.6)} />
      <rect x="-3.2" y="-1" width="6.4" height="7.5" rx="1.4" fill={ids.cap} />
      <path d="M-3.4 6C-8 10.5-7.4 17.8 0 25C7.4 17.8 8 10.5 3.4 6Z" fill={ids.glass(k)} />
      <path d="M-2.3 9.5C-4 12.5-3.8 16-2 19" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1.3" strokeLinecap="round" fill="none" />
    </g>
  )
}

/** Banderín de tela con la bandera de Costa Rica, sombra de pliegue, dobladillo y costura. */
export function Pennant({ i, style, ids }: OrnamentProps) {
  const [blue, white, red] = style.tones
  const stripes = [[0, 7.3, blue], [7.3, 7.3, white], [14.6, 14.6, red], [29.2, 7.3, white], [36.5, 8, blue]] as const
  return (
    <g className="animate-decor-flag motion-reduce:animate-none" style={delay(i, 4)}>
      <path d={FLAG_PATH} transform="translate(1.6 2.4)" fill="#000000" opacity="0.16" />
      <g clipPath={ids.flag}>
        {stripes.map(([y, h, t]) => <rect key={y} x="-18" y={y} width="36" height={h} fill={t?.main} />)}
        <rect x="-18" y="0" width="36" height="44" fill={ids.shade} />
      </g>
      <path d={FLAG_PATH} fill="none" stroke="#000000" strokeOpacity="0.14" strokeWidth="0.6" />
      <rect x="-18.5" y="-1.6" width="37" height="4" rx="1" fill="#F3EBD6" />
      <line x1="-16" y1="4" x2="16" y2="4" stroke="#000000" strokeOpacity="0.22" strokeWidth="0.6" strokeDasharray="1.6 1.4" />
    </g>
  )
}

/** Estrella de metal facetada que cuelga de un hilo y se mece; algunas tienen un destello. */
export function Star({ i, tone, style }: OrnamentProps) {
  const r = [13, 9.5, 15, 10.5][i % 4]!
  const y = drop(i) + r
  return (
    <g className="animate-decor-flag motion-reduce:animate-none" style={delay(i, 4)}>
      <line x1="0" y1="0" x2="0" y2={y - r * 0.9} stroke={style.wire.twist} strokeWidth="0.7" />
      <g transform={`translate(0 ${y}) rotate(${i % 2 ? 8 : -6})`}>
        {starFacets(r).map((f) => (
          <g key={f.light}>
            <polygon points={f.light} fill={tone.light} />
            <polygon points={f.dark} fill={tone.main} />
          </g>
        ))}
        <circle r={r * 0.16} fill={tone.light} />
      </g>
      {i % 3 === 0 && (
        <path
          transform={`translate(${r + 4} ${y - r})`}
          d="M0-5L1 -1 5 0 1 1 0 5-1 1-5 0-1-1Z"
          fill="#FFFFFF"
          className="animate-decor-twinkle motion-reduce:animate-none"
          style={delay(i, 1.6)}
        />
      )}
    </g>
  )
}

/** Corazón brillante (como de vidrio o papel metalizado) que cuelga y se mece. */
export function Heart({ i, k, ids, style }: OrnamentProps) {
  const s = [1, 0.72, 0.86][i % 3]!
  const y = drop(i)
  return (
    <g className="animate-decor-flag motion-reduce:animate-none" style={delay(i, 4)}>
      <line x1="0" y1="0" x2="0" y2={y + 2} stroke={style.wire.twist} strokeWidth="0.7" />
      <g transform={`translate(0 ${y + 2}) scale(${s})`}>
        <path d={HEART} fill={ids.glass(k)} />
        <ellipse cx="-6.5" cy="2.6" rx="2.8" ry="1.6" transform="rotate(-35 -6.5 2.6)" fill="#FFFFFF" opacity="0.7" />
        <circle cx="-2.6" cy="0.6" r="0.9" fill="#FFFFFF" opacity="0.8" />
      </g>
    </g>
  )
}

/** Flor de cinco pétalos sobre la enredadera, con hojas entre una y otra. */
export function Flower({ i, k, ids }: OrnamentProps) {
  const s = i % 2 ? 0.9 : 1.15
  return (
    <g>
      <path d={LEAF} transform="translate(9 1) rotate(-28)" fill="#3F8F3A" />
      <path d={LEAF} transform="translate(9 1) rotate(32) scale(0.8)" fill="#2F6E2B" />
      <g transform={`scale(${s}) rotate(${i * 17})`}>
        {[0, 72, 144, 216, 288].map((a) => <path key={a} d={PETAL} transform={`rotate(${a})`} fill={ids.glass(k)} stroke="#000000" strokeOpacity="0.08" strokeWidth="0.4" />)}
        <circle r="3.4" fill="#F5B301" />
        <circle r="3.4" fill="none" stroke="#B45309" strokeOpacity="0.5" strokeWidth="0.6" />
        <circle cx="-0.9" cy="-1" r="1" fill="#FFF3B0" />
      </g>
    </g>
  )
}

/** Calabaza con gajos, tallo y una cara que brilla por dentro como un farol. */
export function Pumpkin({ i, k, ids, style }: OrnamentProps) {
  const y = drop(i) + 12
  return (
    <g className="animate-decor-flag motion-reduce:animate-none" style={delay(i, 4)}>
      <line x1="0" y1="0" x2="0" y2={y - 10} stroke={style.wire.twist} strokeWidth="0.8" />
      <g transform={`translate(0 ${y}) scale(${i % 2 ? 0.85 : 1})`}>
        <circle r="22" fill={ids.ember} className="animate-decor-glow motion-reduce:animate-none" style={delay(i, 2.6)} />
        <path d="M0-8C0-11 1.5-13.5 4-14.5" stroke="#4D7C0F" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        {[-9, 9, -4.5, 4.5, 0].map((x) => (
          <ellipse key={x} cx={x} cy="1" rx={x === 0 ? 6.5 : Math.abs(x) > 5 ? 5.5 : 6.5} ry={x === 0 ? 10 : 9} fill={ids.glass(k)} stroke="#000000" strokeOpacity="0.18" strokeWidth="0.5" />
        ))}
        <path d="M-6-1.5L-3.2-4.5-1.4-0.8ZM6-1.5L3.2-4.5 1.4-0.8ZM-6.5 3.5L-4 5.4-2 3.8 0 5.6 2 3.8 4 5.4 6.5 3.5 4 7.6 0 8.6-4 7.6Z" fill="#FFE58A" />
      </g>
    </g>
  )
}
