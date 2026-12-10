import { useId, type ComponentType } from 'react'
import DecorDefs, { decorIds } from './DecorDefs'
import { Flower, Heart, Light, Pennant, Pumpkin, Star, type OrnamentProps } from './DecorOrnaments'
import { GARLAND_LENGTH, spots, wireAngle, wirePath, wireY } from '../../utils/decorGeometry'
import type { GarlandShape, SeasonStyle } from '../../config/seasonalDecor'

/**
 * Cómo se arma cada guirnalda: separación entre adornos, largo y caída de cada curva del hilo,
 * grosor del hilo, si lleva torsión (cordón) y si el adorno sigue la inclinación del hilo.
 */
const LAYOUT: Record<GarlandShape, { spacing: number; period: number; sag: number; width: number; twist: boolean; tilt: boolean; Ornament: ComponentType<OrnamentProps> }> = {
  lights: { spacing: 42, period: 168, sag: 7, width: 1.7, twist: true, tilt: false, Ornament: Light },
  pennants: { spacing: 40, period: 240, sag: 9, width: 2.4, twist: true, tilt: true, Ornament: Pennant },
  stars: { spacing: 56, period: 280, sag: 5, width: 1, twist: false, tilt: false, Ornament: Star },
  hearts: { spacing: 46, period: 230, sag: 6, width: 1, twist: false, tilt: false, Ornament: Heart },
  flowers: { spacing: 40, period: 200, sag: 6, width: 2.6, twist: true, tilt: false, Ornament: Flower },
  pumpkins: { spacing: 62, period: 248, sag: 7, width: 1.3, twist: false, tilt: false, Ornament: Pumpkin },
}

/**
 * Guirnalda que cruza todo el ancho: un hilo que cuelga en curvas y adornos dibujados con luz,
 * sombra y brillo (vidrio, tela o metal). Se dibuja un tramo y se repite hasta 3000 px; la
 * pantalla recorta lo que sobra, así se adapta a cualquier ancho sin estirarse. Cada adorno se mueve a su propio ritmo.
 */
export default function Garland({ style }: { style: SeasonStyle }) {
  const gid = useId().replace(/:/g, '')
  const ids = decorIds(gid)
  const { spacing, period, sag, width, twist, tilt, Ornament } = LAYOUT[style.shape]
  /** Un tramo (una curva del hilo con sus adornos); se repite con <use> a lo ancho. */
  const wire = wirePath(period, period, sag)
  const cord = (
    <g>
      <path d={wire} stroke={style.wire.main} strokeWidth={width} fill="none" strokeLinecap="round" />
      {twist && <path d={wire} stroke={style.wire.twist} strokeWidth={width * 0.55} strokeDasharray="2.4 2.6" fill="none" />}
    </g>
  )
  return (
    <svg aria-hidden="true" width="100%" height={style.height} className="block overflow-hidden drop-shadow-[0_3px_3px_rgb(0_0_0/0.28)]">
      <DecorDefs gid={gid} style={style} />
      <defs>
        <g id={`${gid}-tramo`}>
          {!tilt && cord}
          {spots(period, spacing).map((x, i) => {
            const k = i % style.tones.length
            const angle = tilt ? wireAngle(x, period, sag) : 0
            return (
              <g key={x} transform={`translate(${x} ${wireY(x, period, sag).toFixed(2)}) rotate(${angle.toFixed(2)})`}>
                <Ornament i={i} k={k} tone={style.tones[k]!} style={style} ids={ids} />
              </g>
            )
          })}
          {tilt && cord}
        </g>
      </defs>
      {Array.from({ length: Math.ceil(GARLAND_LENGTH / period) }, (_, n) => (
        <use key={n} href={`#${gid}-tramo`} x={n * period} />
      ))}
    </svg>
  )
}
