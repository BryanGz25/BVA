import { useId, type ReactNode } from 'react'
import type { GarlandShape, SeasonStyle } from '../../config/seasonalDecor'

/** Ancho y alto de un tramo de guirnalda; el patrón lo repite a todo el ancho de la pantalla. */
const W = 360
const H = 44
/** Largo de cada curva del hilo: el tramo tiene tres. */
const SAG = 120
/** 12 adornos por tramo: así 3 o 4 colores se alternan sin repetir dos iguales seguidos. */
const SPOTS = Array.from({ length: 12 }, (_, i) => 15 + 30 * i)
const hangY = (x: number) => 4 + Math.sin(((x % SAG) / SAG) * Math.PI) * 6

/** Un adorno de la guirnalda en (x, y), con su color. */
function Ornament({ shape, x, y, color }: { shape: GarlandShape; x: number; y: number; color: string }) {
  const edge = '#9CA3AF'
  switch (shape) {
    case 'pennants':
      return <polygon points={`${x - 10},${y} ${x + 10},${y} ${x},${y + 24}`} fill={color} stroke={edge} strokeWidth="0.6" />
    case 'lights':
      return (
        <g>
          <rect x={x - 2.5} y={y} width="5" height="4" rx="1" fill="#374151" />
          <ellipse cx={x} cy={y + 11} rx="5" ry="7.5" fill={color} />
          <ellipse cx={x - 1.6} cy={y + 8.5} rx="1.4" ry="2.4" fill="#FFFFFF" opacity="0.55" />
        </g>
      )
    case 'hearts':
      return <path transform={`translate(${x - 8} ${y + 2}) scale(1.15)`} d="M0 4C0-1 7-1 7 4C7-1 14-1 14 4C14 9 7 12 7 15C7 12 0 9 0 4Z" fill={color} />
    case 'flowers':
      return (
        <g transform={`translate(${x} ${y + 12})`}>
          {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 5} cy={Math.sin((a * Math.PI) / 180) * 5} r="4" fill={color} />)}
          <circle r="3" fill="#FACC15" />
        </g>
      )
    case 'stars':
      return <polygon transform={`translate(${x} ${y + 12})`} points="0,-10 2.9,-3.1 10,-3.1 4.3,1.6 6.5,9 0,4.6 -6.5,9 -4.3,1.6 -10,-3.1 -2.9,-3.1" fill={color} />
    case 'pumpkins':
      return (
        <g transform={`translate(${x} ${y + 13})`}>
          <rect x="-1" y="-11" width="2.5" height="4" rx="1" fill="#15803D" />
          <ellipse rx="9" ry="7.5" fill={color} />
          <path d="M-3-7Q-5 0-3 7M3-7Q5 0 3 7" stroke="#00000033" strokeWidth="1" fill="none" />
        </g>
      )
  }
}

/** Un patrón SVG con el hilo y los adornos de un tramo; `shift` corre los colores (para titilar). */
function Pattern({ id, style, shift, children }: { id: string; style: SeasonStyle; shift: number; children?: ReactNode }) {
  return (
    <pattern id={id} width={W} height={H} patternUnits="userSpaceOnUse">
      <path d={`M0 4 Q${SAG / 2} 16 ${SAG} 4 T${SAG * 2} 4 T${W} 4`} stroke={style.string} strokeWidth="1.2" fill="none" />
      {SPOTS.map((x, i) => (
        <Ornament key={x} shape={style.shape} x={x} y={hangY(x)} color={style.colors[(i + shift) % style.colors.length]!} />
      ))}
      {children}
    </pattern>
  )
}

/**
 * Guirnalda que cruza todo el ancho (se adapta sola: el patrón se repite). En Navidad hay una
 * segunda capa con los colores corridos que aparece y desaparece, y así las luces titilan.
 */
export default function Garland({ style }: { style: SeasonStyle }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg aria-hidden="true" width="100%" height={H} className="block origin-top animate-decor-sway motion-reduce:animate-none">
      <defs>
        <Pattern id={`${id}-a`} style={style} shift={0} />
        {style.shape === 'lights' && <Pattern id={`${id}-b`} style={style} shift={1} />}
      </defs>
      <rect width="100%" height={H} fill={`url(#${id}-a)`} />
      {style.shape === 'lights' && <rect width="100%" height={H} fill={`url(#${id}-b)`} className="animate-decor-twinkle motion-reduce:hidden" />}
    </svg>
  )
}
